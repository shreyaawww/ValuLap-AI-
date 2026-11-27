import { createSeededRng } from './encoding';

export interface SerializedTreeNode {
  isLeaf: boolean;
  value?: number;
  featureIndex?: number;
  threshold?: number;
  left?: SerializedTreeNode;
  right?: SerializedTreeNode;
  varianceReduction?: number;
}

export interface SerializedLinearModel {
  type: 'Linear Regression';
  weights: number[];
  bias: number;
}

export interface SerializedDecisionTreeModel {
  type: 'Decision Tree Regression';
  root: SerializedTreeNode;
  featureImportances: number[];
}

export interface SerializedRandomForestModel {
  type: 'Random Forest Regression';
  trees: SerializedTreeNode[];
  featureImportances: number[];
}

export type SerializedModel =
  | SerializedLinearModel
  | SerializedDecisionTreeModel
  | SerializedRandomForestModel;

function solveLinearSystem(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
    }
    const pivot = Math.abs(M[col][col]) < 1e-10 ? 1e-10 : M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / pivot;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    const diag = Math.abs(M[i][i]) < 1e-10 ? 1e-10 : M[i][i];
    x[i] = sum / diag;
  }
  return x;
}

export function trainLinearRegression(
  X: number[][],
  y: number[],
  ridgeLambda = 2.5
): SerializedLinearModel {
  const n = X.length;
  const d = X[0]?.length ?? 0;
  const meanY = n > 0 ? y.reduce((a, b) => a + b, 0) / n : 0;

  if (n === 0 || d === 0) {
    return { type: 'Linear Regression', weights: [], bias: meanY };
  }

  const xtx: number[][] = Array.from({ length: d }, () => new Array(d).fill(0));
  const xty: number[] = new Array(d).fill(0);

  for (let i = 0; i < n; i++) {
    const yi = y[i] - meanY;
    for (let j = 0; j < d; j++) {
      const xij = X[i][j];
      xty[j] += xij * yi;
      for (let k = j; k < d; k++) {
        xtx[j][k] += xij * X[i][k];
      }
    }
  }

  for (let j = 0; j < d; j++) {
    for (let k = 0; k < j; k++) {
      xtx[j][k] = xtx[k][j];
    }
    xtx[j][j] += ridgeLambda;
  }

  const weights = solveLinearSystem(xtx, xty);
  return {
    type: 'Linear Regression',
    weights,
    bias: meanY,
  };
}

export function predictLinear(model: SerializedLinearModel, x: number[]): number {
  let sum = model.bias;
  for (let i = 0; i < model.weights.length; i++) {
    sum += model.weights[i] * (x[i] ?? 0);
  }
  return Math.max(2500, Math.round(sum));
}

interface TreeTrainOptions {
  maxDepth: number;
  minSamplesLeaf: number;
  maxFeatures: number;
  rng: () => number;
}

function buildCartNode(
  X: number[][],
  y: number[],
  indices: number[],
  depth: number,
  options: TreeTrainOptions,
  importanceAccum: number[]
): SerializedTreeNode {
  const count = indices.length;
  let sum = 0;
  for (const idx of indices) sum += y[idx];
  const mean = count > 0 ? sum / count : 0;

  if (depth >= options.maxDepth || count < options.minSamplesLeaf * 2) {
    return { isLeaf: true, value: mean };
  }

  let totalSqErr = 0;
  for (const idx of indices) {
    const diff = y[idx] - mean;
    totalSqErr += diff * diff;
  }
  if (totalSqErr < 1e-6) {
    return { isLeaf: true, value: mean };
  }

  const numFeatures = X[0].length;
  const featureCandidates = Array.from({ length: numFeatures }, (_, i) => i);
  if (options.maxFeatures < numFeatures) {
    for (let i = featureCandidates.length - 1; i > 0; i--) {
      const j = Math.floor(options.rng() * (i + 1));
      [featureCandidates[i], featureCandidates[j]] = [featureCandidates[j], featureCandidates[i]];
    }
  }
  const selectedFeatures = featureCandidates.slice(0, options.maxFeatures);

  let bestFeature = -1;
  let bestThreshold = 0;
  let bestGain = 0;
  let bestLeftIndices: number[] = [];
  let bestRightIndices: number[] = [];

  for (const feat of selectedFeatures) {
    const sorted = [...indices].sort((a, b) => X[a][feat] - X[b][feat]);
    let leftSum = 0;
    let leftSqSum = 0;
    let rightSum = sum;
    let rightSqSum = 0;
    for (const idx of sorted) {
      rightSqSum += y[idx] * y[idx];
    }

    for (let i = 0; i < count - 1; i++) {
      const idx = sorted[i];
      const nextIdx = sorted[i + 1];
      const yi = y[idx];
      leftSum += yi;
      leftSqSum += yi * yi;
      rightSum -= yi;
      rightSqSum -= yi * yi;

      const leftCount = i + 1;
      const rightCount = count - leftCount;

      if (leftCount < options.minSamplesLeaf || rightCount < options.minSamplesLeaf) {
        continue;
      }
      if (Math.abs(X[idx][feat] - X[nextIdx][feat]) < 1e-9) {
        continue;
      }

      const leftErr = leftSqSum - (leftSum * leftSum) / leftCount;
      const rightErr = rightSqSum - (rightSum * rightSum) / rightCount;
      const gain = totalSqErr - (leftErr + rightErr);

      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = feat;
        bestThreshold = (X[idx][feat] + X[nextIdx][feat]) / 2;
        bestLeftIndices = sorted.slice(0, leftCount);
        bestRightIndices = sorted.slice(leftCount);
      }
    }
  }

  if (bestFeature === -1 || bestGain <= 1e-6) {
    return { isLeaf: true, value: mean };
  }

  importanceAccum[bestFeature] += bestGain;

  return {
    isLeaf: false,
    featureIndex: bestFeature,
    threshold: bestThreshold,
    varianceReduction: bestGain,
    left: buildCartNode(X, y, bestLeftIndices, depth + 1, options, importanceAccum),
    right: buildCartNode(X, y, bestRightIndices, depth + 1, options, importanceAccum),
  };
}

function predictTreeNode(node: SerializedTreeNode, x: number[]): number {
  if (node.isLeaf) return node.value ?? 0;
  const val = x[node.featureIndex ?? 0] ?? 0;
  if (val <= (node.threshold ?? 0)) {
    return node.left ? predictTreeNode(node.left, x) : 0;
  }
  return node.right ? predictTreeNode(node.right, x) : 0;
}

export function trainDecisionTree(
  X: number[][],
  y: number[],
  maxDepth = 7,
  minSamplesLeaf = 2,
  seed = 42
): SerializedDecisionTreeModel {
  const d = X[0]?.length ?? 0;
  const importanceAccum = new Array(d).fill(0);
  const indices = Array.from({ length: X.length }, (_, i) => i);
  const rng = createSeededRng(seed);

  const root = buildCartNode(
    X,
    y,
    indices,
    0,
    { maxDepth, minSamplesLeaf, maxFeatures: d, rng },
    importanceAccum
  );

  const totalImp = importanceAccum.reduce((a, b) => a + b, 0) || 1;
  return {
    type: 'Decision Tree Regression',
    root,
    featureImportances: importanceAccum.map((v) => v / totalImp),
  };
}

export function predictDecisionTree(model: SerializedDecisionTreeModel, x: number[]): number {
  return Math.max(2500, Math.round(predictTreeNode(model.root, x)));
}

export function trainRandomForest(
  X: number[][],
  y: number[],
  nTrees = 36,
  maxDepth = 8,
  minSamplesLeaf = 2,
  seed = 42
): SerializedRandomForestModel {
  const n = X.length;
  const d = X[0]?.length ?? 0;
  const maxFeatures = Math.max(2, Math.round(d * 0.55));
  const rng = createSeededRng(seed);
  const trees: SerializedTreeNode[] = [];
  const importanceAccum = new Array(d).fill(0);

  for (let t = 0; t < nTrees; t++) {
    const bootIndices: number[] = [];
    for (let i = 0; i < n; i++) {
      bootIndices.push(Math.floor(rng() * n));
    }
    const tree = buildCartNode(
      X,
      y,
      bootIndices,
      0,
      { maxDepth, minSamplesLeaf, maxFeatures, rng },
      importanceAccum
    );
    trees.push(tree);
  }

  const totalImp = importanceAccum.reduce((a, b) => a + b, 0) || 1;
  return {
    type: 'Random Forest Regression',
    trees,
    featureImportances: importanceAccum.map((v) => v / totalImp),
  };
}

export function predictRandomForest(
  model: SerializedRandomForestModel,
  x: number[]
): { prediction: number; stdDev: number } {
  if (model.trees.length === 0) return { prediction: 25000, stdDev: 0 };
  const preds = model.trees.map((tree) => predictTreeNode(tree, x));
  const mean = preds.reduce((a, b) => a + b, 0) / preds.length;
  const variance =
    preds.reduce((acc, p) => acc + (p - mean) * (p - mean), 0) / preds.length;
  return {
    prediction: Math.max(2500, Math.round(mean)),
    stdDev: Math.round(Math.sqrt(variance)),
  };
}

export function predictWithSerializedModel(
  model: SerializedModel,
  x: number[]
): { prediction: number; stdDev: number } {
  if (model.type === 'Linear Regression') {
    return { prediction: predictLinear(model, x), stdDev: 0 };
  }
  if (model.type === 'Decision Tree Regression') {
    return { prediction: predictDecisionTree(model, x), stdDev: 0 };
  }
  return predictRandomForest(model, x);
}
