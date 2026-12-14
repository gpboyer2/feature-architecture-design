/**
 * shapes 包入口（barrel）：对外只暴露解析层与图模型的公共 API。
 * 调用方一律 `import { ... } from './lib/shapes/index.mjs'`，
 * 不直接依赖内部文件名，日后拆分/改名不影响调用方。
 */

export {
  diagramKind,
  flowchartNodes,
  stateNodes,
  parseMarks,
  shapeIndex,
  bindGaps,
  unboundIds,
  bindingTable,
  stateDiagramIssues,
  decisionNodeIds,
} from './parse.mjs';

export { graphModel } from './graph.mjs';
