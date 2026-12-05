export type JudgeSubMode = 'mock' | 'replay';

export type NodeRole =
  | 'sender'
  | 'relay'
  | 'bridge'
  | 'gateway'
  | 'responder'
  | 'dashboard';

export interface SimNode {
  id: string;
  code: string;
  name: string;
  role: NodeRole;
  online: boolean;
  hasInternet: boolean;
  batteryPct?: number;
  x: number;
  y: number;
  coverageRadius: number;
}

export interface SimLink {
  id: string;
  from: string;
  to: string;
}

export type ScenarioId =
  | 'direct'
  | 'one_hop'
  | 'multi_hop'
  | 'branching'
  | 'no_gateway'
  | 'relay_disconnected';

export interface ScenarioDefinition {
  id: ScenarioId;
  title: string;
  subtitle: string;
  description: string;
  nodes: SimNode[];
  links: SimLink[];
  defaultSenderId: string;
}

export type DeliveryState =
  | 'READY'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'WAITING_FOR_GATEWAY'
  | 'BLOCKED';

export type StepType =
  | 'create'
  | 'transmit'
  | 'receive'
  | 'forward'
  | 'gateway_upload'
  | 'delivered'
  | 'waiting'
  | 'blocked';

export interface SimulationStep {
  stepIndex: number;
  type: StepType;
  fromNodeId: string;
  toNodeId: string;
  currentNodeId: string;
  linkId: string | null;
  hopNumber: number;
  title: string;
  description: string;
  deliveryState: DeliveryState;
}

export interface RouteComputation {
  steps: SimulationStep[];
  routeNodeIds: string[];
  gatewayNodeId: string | null;
  finalState: DeliveryState;
  hopCount: number;
  blockedAtNodeId: string | null;
  blockedReason: string | null;
  hasAlternateRoute: boolean;
}

export type PlaybackSpeed = 0.5 | 1 | 2;
