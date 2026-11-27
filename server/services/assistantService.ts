import { GoogleGenAI } from '@google/genai';
import { LaptopSpecInput } from '../../shared/types';
import { formatInr, formatStorageLabel } from '../../shared/validation';

export interface AssistantRequestPayload {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  laptopContext?: {
    specs?: LaptopSpecInput;
    estimatedPriceInr?: number;
    askingPriceInr?: number;
    isDemoMode?: boolean;
  } | null;
}

export interface AssistantReply {
  reply: string;
  source: 'gemini' | 'fallback';
}

const SYSTEM_INSTRUCTION = `You are the ValuLap AI Laptop Buying & Selling Assistant for the Indian used-laptop market (currency: INR ₹).
Follow these strict rules:
1. Never invent verified live market prices or claim you performed external market research.
2. Never claim to have physically inspected a laptop and never guarantee a device's quality or condition.
3. Clearly distinguish model-generated estimates (and note if an estimate is from Demo Mode) from general buying/selling guidance.
4. Keep advice practical, concise, structured with bullet points when helpful, and tailored to Indian buyers and sellers (e.g., battery cycle check, hinge/screen inspection, thermal throttling check, charger wattage, bill/warranty verification, SSD health via CrystalDiskInfo/SMART).
5. When laptop specs and a model estimate are provided in context, analyze how age, processor series, RAM, SSD vs HDD, dedicated GPU, and physical condition affect the estimate.`;

function buildRuleBasedFallback(payload: AssistantRequestPayload): string {
  const q = payload.message.toLowerCase();
  const ctx = payload.laptopContext;
  const specSummary = ctx?.specs
    ? `${ctx.specs.brand} (${ctx.specs.ageYears} yrs, ${ctx.specs.processorBrand} ${ctx.specs.processorSeries}, ${ctx.specs.ramGb}GB RAM, ${formatStorageLabel(ctx.specs.storageGb)} ${ctx.specs.storageType}, ${ctx.specs.graphicsType} GPU, ${ctx.specs.condition} condition)`
    : null;

  if (ctx?.specs && ctx.estimatedPriceInr) {
    const modeNote = ctx.isDemoMode
      ? ' (illustrative Demo Mode estimate)'
      : ' (trained ML model estimate)';
    const askingComparison =
      ctx.askingPriceInr && ctx.askingPriceInr > 0
        ? ctx.askingPriceInr > ctx.estimatedPriceInr * 1.12
          ? `The asking price (${formatInr(ctx.askingPriceInr)}) is noticeably above the model estimate (${formatInr(ctx.estimatedPriceInr)}). Consider negotiating unless the seller provides verified active warranty, original bill, or near-new battery health.`
          : ctx.askingPriceInr < ctx.estimatedPriceInr * 0.85
            ? `The asking price (${formatInr(ctx.askingPriceInr)}) is below the model estimate (${formatInr(ctx.estimatedPriceInr)}). Inspect carefully for hidden defects, battery wear, screen dead pixels, or missing original charger.`
            : `The asking price (${formatInr(ctx.askingPriceInr)}) sits close to the model estimate (${formatInr(ctx.estimatedPriceInr)}).`
        : '';

    return [
      `Based on the configured laptop — ${specSummary} — the model estimate is ${formatInr(ctx.estimatedPriceInr)}${modeNote}.`,
      askingComparison,
      'Note: Model estimates are analytical approximations, not guaranteed sale prices or verified market listings. Before buying or finalizing a price, physically inspect battery wear, SSD SMART health, display uniformity, keyboard/trackpad response, and port stability.',
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  if (q.includes('worth') || q.includes('asking price') || q.includes('fair')) {
    return [
      'To judge whether a seller’s asking price is reasonable:',
      '• Run the exact specs (brand, age, processor series, RAM, SSD/HDD, GPU, condition) through the ValuLap AI Price Predictor to get an analytical baseline.',
      '• Compare the asking price against that estimate while factoring in items the baseline model may not capture: remaining manufacturer warranty, battery cycle count, original purchase invoice, and any upgrades.',
      '• Remember that no automated estimate replaces physical inspection or guarantees hardware quality.',
    ].join('\n');
  }

  if (q.includes('check before buying') || q.includes('inspect')) {
    return [
      'Essential checklist before buying a used laptop:',
      '• Battery & Charger: Check battery wear level / cycle count and confirm an original OEM power adapter is included.',
      '• Display & Hinges: Inspect for dead pixels, backlight bleed, and loose or creaking lid hinges.',
      '• Storage & Thermals: Verify SSD health (SMART status) and run a brief load test to check fan noise and thermal throttling.',
      '• Ports, Keyboard & Webcam: Test every USB/HDMI/Type-C port, all keys, trackpad gestures, Wi-Fi, and mic/camera.',
      '• Ownership Proof: Request the original purchase bill and verify the serial number matches the BIOS.',
    ].join('\n');
  }

  if (q.includes('age') || q.includes('depreciation')) {
    return [
      'How laptop age affects resale value:',
      '• Years 1–2 typically see the steepest drop from original retail pricing as newer CPU generations launch.',
      '• Years 3–5 stabilize into a functional mid-market band where RAM (16GB+) and SSD storage preserve usability better than older 4GB/HDD machines.',
      '• Beyond 5 years, battery degradation, BIOS/OS support limits, and worn keyboards weigh heavily on resale value. Use the Depreciation Analysis page to see how our trained model projects value across 0–8 years for your specs.',
    ].join('\n');
  }

  if (q.includes('specifications') || q.includes('matter most') || q.includes('spec')) {
    return [
      'Specifications that typically drive used laptop resale value most:',
      '• Processor Generation & Tier (e.g., Core i5/i7, Ryzen 5/7, or Apple M-series) determine real-world longevity.',
      '• RAM Capacity (8GB minimum for light work; 16GB+ retains significantly stronger resale demand).',
      '• Storage Type (SSD vs HDD): Laptops with NVMe/SATA SSDs command stronger resale value and responsiveness than mechanical HDDs.',
      '• Dedicated Graphics & Physical Condition: Dedicated GPUs add value for creators/gamers, while clean chassis and screen condition build buyer trust.',
    ].join('\n');
  }

  if (q.includes('selling') || q.includes('sell')) {
    return [
      'Steps before listing your laptop for sale:',
      '• Back up personal files, sign out of accounts, and perform a clean OS reset.',
      '• Clean the display, keyboard, and vents, and photograph any minor cosmetic marks transparently.',
      '• Gather the original charger, box, and purchase invoice if available.',
      '• Use ValuLap AI’s Predict Price and Depreciation tools to benchmark an asking price range based on age and condition.',
    ].join('\n');
  }

  return [
    'I can help you interpret ValuLap AI price estimates, compare two laptop configurations, or prepare a buyer/seller inspection checklist.',
    'Try sharing specific laptop specs (brand, age, processor, RAM, storage, condition) along with a seller’s asking price, or open the Predict Price page to attach an estimate to our conversation.',
  ].join('\n\n');
}

export async function generateAssistantReply(
  payload: AssistantRequestPayload
): Promise<AssistantReply> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const isConfigured =
    Boolean(apiKey) && apiKey !== 'MY_GEMINI_API_KEY' && apiKey!.length > 10;

  if (!isConfigured) {
    return {
      reply: buildRuleBasedFallback(payload),
      source: 'fallback',
    };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const contextBlock = payload.laptopContext?.specs
      ? `\n\nAttached Laptop Context:\n- Brand: ${payload.laptopContext.specs.brand}\n- Age: ${payload.laptopContext.specs.ageYears} years\n- Processor: ${payload.laptopContext.specs.processorBrand} ${payload.laptopContext.specs.processorSeries}\n- RAM: ${payload.laptopContext.specs.ramGb}GB\n- Storage: ${formatStorageLabel(payload.laptopContext.specs.storageGb)} ${payload.laptopContext.specs.storageType}\n- Graphics: ${payload.laptopContext.specs.graphicsType}\n- Condition: ${payload.laptopContext.specs.condition}${
          payload.laptopContext.estimatedPriceInr
            ? `\n- Model Estimated Resale Value: ${formatInr(payload.laptopContext.estimatedPriceInr)} (${payload.laptopContext.isDemoMode ? 'DEMO MODE illustrative sample model' : 'Trained ML model'})`
            : ''
        }${
          payload.laptopContext.askingPriceInr
            ? `\n- Seller Asking Price: ${formatInr(payload.laptopContext.askingPriceInr)}`
            : ''
        }`
      : '';

    const recentHistory = (payload.history || [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = `${recentHistory ? `Conversation so far:\n${recentHistory}\n\n` : ''}User question: ${payload.message}${contextBlock}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return {
        reply: buildRuleBasedFallback(payload),
        source: 'fallback',
      };
    }

    return {
      reply: text,
      source: 'gemini',
    };
  } catch {
    return {
      reply: buildRuleBasedFallback(payload),
      source: 'fallback',
    };
  }
}
