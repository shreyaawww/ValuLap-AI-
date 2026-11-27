import {
  CompareResponse,
  LaptopSpecInput,
  PredictionResponse,
  SavedPrediction,
} from '../../shared/types';
import { formatInr, formatStorageLabel } from '../../shared/validation';

export interface DriveDatasetFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
}

export interface CreatedWorkspaceResource {
  id: string;
  title: string;
  url: string;
}

export interface CreatedFormResource {
  formId: string;
  title: string;
  responderUri: string;
  editUrl: string;
}

export interface FormResponseRecord {
  responseId: string;
  submittedAt: string;
  answers: Record<string, string>;
}

async function parseGoogleJson<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    const msg =
      data?.error?.message || `Google Workspace API request failed (${res.status}).`;
    throw new Error(msg);
  }
  return data as T;
}

export async function listDriveDatasetFiles(
  accessToken: string
): Promise<DriveDatasetFile[]> {
  const q = encodeURIComponent(
    "(mimeType='text/csv' or mimeType='application/vnd.google-apps.spreadsheet' or name contains '.csv') and trashed=false"
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&pageSize=20&fields=files(id,name,mimeType,modifiedTime)&orderBy=modifiedTime%20desc`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  const data = await parseGoogleJson<{ files?: DriveDatasetFile[] }>(res);
  return data.files || [];
}

export async function downloadDriveFileAsCsv(
  accessToken: string,
  file: DriveDatasetFile
): Promise<string> {
  const safeId = encodeURIComponent(file.id);
  const url =
    file.mimeType === 'application/vnd.google-apps.spreadsheet'
      ? `https://www.googleapis.com/drive/v3/files/${safeId}/export?mimeType=text/csv`
      : `https://www.googleapis.com/drive/v3/files/${safeId}?alt=media`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    throw new Error(`Unable to read "${file.name}" from Google Drive (${res.status}).`);
  }
  return res.text();
}

export async function exportValuationToGoogleDoc(
  accessToken: string,
  specs: LaptopSpecInput,
  prediction: PredictionResponse
): Promise<CreatedWorkspaceResource> {
  const title = `ValuLap AI Valuation — ${specs.brand} ${specs.processorSeries}`;
  const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });

  const doc = await parseGoogleJson<{ documentId: string; title: string }>(createRes);
  const safeDocId = encodeURIComponent(doc.documentId);

  const lines = [
    'VALULAP AI — USED LAPTOP VALUATION REPORT\n',
    `Generated: ${new Date().toLocaleString('en-IN')}\n`,
    `Mode: ${prediction.isDemoMode ? 'DEMO MODE (Illustrative Sample Model)' : 'Trained ML Model'}\n`,
    `Algorithm: ${prediction.algorithm}\n\n`,
    `ESTIMATED RESALE VALUE: ${formatInr(prediction.estimatedPriceInr)}\n`,
    `Disclaimer: ${prediction.disclaimer}\n\n`,
    'LAPTOP SPECIFICATIONS\n',
    `• Brand: ${specs.brand}\n`,
    `• Age: ${specs.ageYears} years\n`,
    `• Processor: ${specs.processorBrand} ${specs.processorSeries}\n`,
    `• Memory: ${specs.ramGb}GB RAM\n`,
    `• Storage: ${formatStorageLabel(specs.storageGb)} ${specs.storageType}\n`,
    `• Graphics: ${specs.graphicsType}\n`,
    `• Physical Condition: ${specs.condition}\n`,
    specs.batteryHealthPct !== null && specs.batteryHealthPct !== undefined
      ? `• Battery Health (contextual note): ${specs.batteryHealthPct}%\n`
      : '',
    specs.warrantyMonths !== null && specs.warrantyMonths !== undefined
      ? `• Remaining Warranty (contextual note): ${specs.warrantyMonths} months\n`
      : '',
    '\nKEY VALUE FACTORS\n',
    ...prediction.factors.map(
      (f) => `• ${f.feature} (${f.weightPct}% weight): ${f.detail}\n`
    ),
  ]
    .filter(Boolean)
    .join('');

  await parseGoogleJson(
    await fetch(`https://docs.googleapis.com/v1/documents/${safeDocId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              location: { index: 1 },
              text: lines,
            },
          },
        ],
      }),
    })
  );

  return {
    id: doc.documentId,
    title: doc.title,
    url: `https://docs.google.com/document/d/${doc.documentId}/edit`,
  };
}

export async function exportComparisonToGoogleDoc(
  accessToken: string,
  specA: LaptopSpecInput,
  specB: LaptopSpecInput,
  comparison: CompareResponse
): Promise<CreatedWorkspaceResource> {
  const title = `ValuLap AI Comparison — ${specA.brand} vs ${specB.brand}`;
  const createRes = await fetch('https://docs.googleapis.com/v1/documents', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });

  const doc = await parseGoogleJson<{ documentId: string; title: string }>(createRes);
  const safeDocId = encodeURIComponent(doc.documentId);

  const text = [
    'VALULAP AI — LAPTOP COMPARISON REPORT\n',
    `Generated: ${new Date().toLocaleString('en-IN')}\n\n`,
    `Laptop A (${specA.brand} ${specA.processorSeries}, ${specA.ramGb}GB, ${formatStorageLabel(specA.storageGb)} ${specA.storageType}, ${specA.ageYears} yrs, ${specA.condition}): ${formatInr(comparison.laptopA.estimatedPriceInr)}\n`,
    `Laptop B (${specB.brand} ${specB.processorSeries}, ${specB.ramGb}GB, ${formatStorageLabel(specB.storageGb)} ${specB.storageType}, ${specB.ageYears} yrs, ${specB.condition}): ${formatInr(comparison.laptopB.estimatedPriceInr)}\n`,
    `Estimated Difference: ${formatInr(comparison.priceDifferenceInr)}\n\n`,
    'KEY DIFFERENCES\n',
    ...comparison.comparisonHighlights.map((h) => `• ${h}\n`),
  ].join('');

  await parseGoogleJson(
    await fetch(`https://docs.googleapis.com/v1/documents/${safeDocId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [{ insertText: { location: { index: 1 }, text } }],
      }),
    })
  );

  return {
    id: doc.documentId,
    title: doc.title,
    url: `https://docs.google.com/document/d/${doc.documentId}/edit`,
  };
}

export async function exportHistoryToGoogleSheet(
  accessToken: string,
  records: SavedPrediction[]
): Promise<CreatedWorkspaceResource> {
  const title = `ValuLap AI Prediction History (${new Date().toISOString().slice(0, 10)})`;
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [{ properties: { title: 'Valuations' } }],
    }),
  });

  const sheet = await parseGoogleJson<{
    spreadsheetId: string;
    properties: { title: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(createRes);

  const tabName = sheet.sheets?.[0]?.properties?.title || 'Valuations';
  const safeId = encodeURIComponent(sheet.spreadsheetId);
  const safeRange = encodeURIComponent(`'${tabName}'!A1`);

  const rows: (string | number)[][] = [
    [
      'Date',
      'Brand',
      'Age (Years)',
      'Processor Brand',
      'Processor Series',
      'RAM (GB)',
      'Storage Type',
      'Storage (GB)',
      'Graphics',
      'Condition',
      'Estimated Price (INR)',
      'Model Mode',
      'Algorithm',
    ],
    ...records.map((r) => [
      new Date(r.createdAt).toLocaleString('en-IN'),
      r.specs.brand,
      r.specs.ageYears,
      r.specs.processorBrand,
      r.specs.processorSeries,
      r.specs.ramGb,
      r.specs.storageType,
      r.specs.storageGb,
      r.specs.graphicsType,
      r.specs.condition,
      r.estimatedPriceInr,
      r.isDemoMode ? 'DEMO MODE' : 'Trained Model',
      r.algorithm,
    ]),
  ];

  await parseGoogleJson(
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${safeRange}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: rows }),
      }
    )
  );

  return {
    id: sheet.spreadsheetId,
    title: sheet.properties.title,
    url: `https://docs.google.com/spreadsheets/d/${sheet.spreadsheetId}/edit`,
  };
}

export async function readGoogleSheetAsCsv(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; sheetName: string; csvText: string }> {
  const safeId = encodeURIComponent(spreadsheetId.trim());
  // Fetch spreadsheet metadata first so we never hardcode "Sheet1"
  const meta = await parseGoogleJson<{
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${safeId}?fields=properties.title,sheets.properties.title`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    )
  );

  const sheetName = meta.sheets?.[0]?.properties?.title;
  if (!sheetName) {
    throw new Error('No tabs found inside the selected Google Sheet.');
  }

  const safeRange = encodeURIComponent(`'${sheetName}'`);
  const valuesData = await parseGoogleJson<{ values?: string[][] }>(
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${safeId}/values/${safeRange}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    )
  );

  const values = valuesData.values || [];
  const csvText = values
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? '');
          return s.includes(',') || s.includes('"') || s.includes('\n')
            ? `"${s.replace(/"/g, '""')}"`
            : s;
        })
        .join(',')
    )
    .join('\n');

  return {
    title: meta.properties?.title || 'Google Sheet',
    sheetName,
    csvText,
  };
}

export async function createLaptopIntakeGoogleForm(
  accessToken: string
): Promise<CreatedFormResource> {
  const createRes = await fetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      info: {
        title: 'ValuLap AI — Used Laptop Valuation & Market Data Intake',
        documentTitle: 'ValuLap AI Laptop Intake Form',
      },
    }),
  });

  const form = await parseGoogleJson<{
    formId: string;
    info?: { title?: string };
    responderUri?: string;
  }>(createRes);

  const safeFormId = encodeURIComponent(form.formId);
  const questions = [
    'Brand (e.g., Dell, HP, Lenovo, Apple, ASUS, Acer, MSI)',
    'Laptop Age in Years (e.g., 2.5)',
    'Processor Brand & Series (e.g., Intel Core i5, AMD Ryzen 5, Apple M-series)',
    'RAM in GB (4, 8, 16, 32, 64)',
    'Storage Type and Capacity (e.g., 512GB SSD)',
    'Graphics Type (Integrated or Dedicated)',
    'Physical Condition (Excellent, Good, Fair, Poor)',
    'Resale / Asking Price in INR (e.g., 28500)',
  ];

  await parseGoogleJson(
    await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: questions.map((title, index) => ({
          createItem: {
            item: {
              title,
              questionItem: {
                question: {
                  required: true,
                  textQuestion: { paragraph: false },
                },
              },
            },
            location: { index },
          },
        })),
      }),
    })
  );

  return {
    formId: form.formId,
    title: form.info?.title || 'ValuLap AI Laptop Intake Form',
    responderUri: form.responderUri || `https://docs.google.com/forms/d/${form.formId}/viewform`,
    editUrl: `https://docs.google.com/forms/d/${form.formId}/edit`,
  };
}

export async function readGoogleFormResponses(
  accessToken: string,
  formId: string
): Promise<{ title: string; responses: FormResponseRecord[] }> {
  const safeFormId = encodeURIComponent(formId.trim());
  const formMeta = await parseGoogleJson<{
    info?: { title?: string };
    items?: Array<{
      title?: string;
      questionItem?: { question?: { questionId?: string } };
    }>;
  }>(
    await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );

  const questionTitles = new Map<string, string>();
  for (const item of formMeta.items || []) {
    const qId = item.questionItem?.question?.questionId;
    if (qId && item.title) {
      questionTitles.set(qId, item.title);
    }
  }

  const respData = await parseGoogleJson<{
    responses?: Array<{
      responseId?: string;
      lastSubmittedTime?: string;
      answers?: Record<
        string,
        { textAnswers?: { answers?: Array<{ value?: string }> } }
      >;
    }>;
  }>(
    await fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}/responses`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  );

  const responses: FormResponseRecord[] = (respData.responses || []).map((r) => {
    const answers: Record<string, string> = {};
    for (const [qId, ansObj] of Object.entries(r.answers || {})) {
      const label = questionTitles.get(qId) || qId;
      const val =
        ansObj.textAnswers?.answers?.map((a) => a.value || '').join(', ') || '';
      answers[label] = val;
    }
    return {
      responseId: r.responseId || crypto.randomUUID(),
      submittedAt: r.lastSubmittedTime || new Date().toISOString(),
      answers,
    };
  });

  return {
    title: formMeta.info?.title || 'Google Form',
    responses,
  };
}
