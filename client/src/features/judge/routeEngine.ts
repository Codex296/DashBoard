import { SosAlert } from '../../types/alert';
import {
  RouteComputation,
  SimLink,
  SimNode,
  SimulationStep,
} from './types';

function findLinkId(links: SimLink[], a: string, b: string): string | null {
  const match = links.find(
    (l) => (l.from === a && l.to === b) || (l.from === b && l.to === a)
  );
  return match ? match.id : null;
}

function getNeighbors(nodeId: string, nodesMap: Map<string, SimNode>, links: SimLink[]): string[] {
  const neighbors: string[] = [];
  for (const link of links) {
    let other: string | null = null;
    if (link.from === nodeId) other = link.to;
    else if (link.to === nodeId) other = link.from;
    if (!other) continue;
    const otherNode = nodesMap.get(other);
    if (otherNode && otherNode.online && otherNode.role !== 'dashboard') {
      neighbors.push(other);
    }
  }
  return neighbors;
}

/**
 * Computes a valid route and step-by-step animation sequence for the simulated topology.
 * Never animates through offline nodes or unavailable connections.
 */
export function computeSimulatedRoute(
  nodes: SimNode[],
  links: SimLink[],
  senderId: string
): RouteComputation {
  const nodesMap = new Map<string, SimNode>(nodes.map((n) => [n.id, n]));
  const sender = nodesMap.get(senderId);
  const dashboard = nodes.find((n) => n.role === 'dashboard');
  const dashboardId = dashboard?.id ?? 'dashboard';

  if (!sender || !sender.online) {
    return {
      steps: [
        {
          stepIndex: 0,
          type: 'blocked',
          fromNodeId: senderId,
          toNodeId: senderId,
          currentNodeId: senderId,
          linkId: null,
          hopNumber: 0,
          title: 'Sender Offline',
          description: `${sender?.name ?? 'Sender'} is offline and cannot originate an SOS packet.`,
          deliveryState: 'BLOCKED',
        },
      ],
      routeNodeIds: [senderId],
      gatewayNodeId: null,
      finalState: 'BLOCKED',
      hopCount: 0,
      blockedAtNodeId: senderId,
      blockedReason: 'Original sender device is offline.',
      hasAlternateRoute: false,
    };
  }

  // BFS to find shortest path from sender to any online node with internet
  const queue: string[][] = [[senderId]];
  const visited = new Set<string>([senderId]);
  const reachablePaths: string[][] = [[senderId]];
  let gatewayPath: string[] | null = null;

  while (queue.length > 0) {
    const path = queue.shift()!;
    const currentId = path[path.length - 1];
    const currentNode = nodesMap.get(currentId);

    if (currentNode && currentNode.hasInternet) {
      gatewayPath = path;
      break;
    }

    const neighbors = getNeighbors(currentId, nodesMap, links);
    for (const nextId of neighbors) {
      if (!visited.has(nextId)) {
        visited.add(nextId);
        const nextPath = [...path, nextId];
        queue.push(nextPath);
        reachablePaths.push(nextPath);
      }
    }
  }

  const steps: SimulationStep[] = [];
  let stepIdx = 0;

  // Step 0: SOS created at sender
  steps.push({
    stepIndex: stepIdx++,
    type: 'create',
    fromNodeId: sender.id,
    toNodeId: sender.id,
    currentNodeId: sender.id,
    linkId: null,
    hopNumber: 0,
    title: `SOS Created at ${sender.name}`,
    description: `${sender.name} generates an SOS packet addressed to Emergency Dispatch.`,
    deliveryState: 'IN_TRANSIT',
  });

  if (gatewayPath) {
    const gatewayId = gatewayPath[gatewayPath.length - 1];
    const gatewayNode = nodesMap.get(gatewayId)!;
    const hopCount = gatewayPath.length - 1;

    // Mesh relay hops
    for (let i = 0; i < gatewayPath.length - 1; i++) {
      const fromId = gatewayPath[i];
      const toId = gatewayPath[i + 1];
      const fromNode = nodesMap.get(fromId)!;
      const toNode = nodesMap.get(toId)!;
      const linkId = findLinkId(links, fromId, toId);

      steps.push({
        stepIndex: stepIdx++,
        type: 'transmit',
        fromNodeId: fromId,
        toNodeId: toId,
        currentNodeId: fromId,
        linkId,
        hopNumber: i + 1,
        title: `Hop ${i + 1}: ${fromNode.code} → ${toNode.code}`,
        description: `${fromNode.name} forwards the SOS packet over offline mesh to ${toNode.name}.`,
        deliveryState: 'IN_TRANSIT',
      });

      steps.push({
        stepIndex: stepIdx++,
        type: i + 1 === hopCount ? 'gateway_upload' : 'receive',
        fromNodeId: fromId,
        toNodeId: toId,
        currentNodeId: toId,
        linkId,
        hopNumber: i + 1,
        title:
          toNode.hasInternet
            ? `${toNode.name} Ready as Internet Gateway`
            : `${toNode.name} Received Packet`,
        description: toNode.hasInternet
          ? `${toNode.name} has internet access and prepares to upload the original SOS packet.`
          : `${toNode.name} receives and caches the packet for the next hop.`,
        deliveryState: 'IN_TRANSIT',
      });
    }

    // Gateway -> Dashboard upload
    const dbLinkId = findLinkId(links, gatewayId, dashboardId);
    steps.push({
      stepIndex: stepIdx++,
      type: 'transmit',
      fromNodeId: gatewayId,
      toNodeId: dashboardId,
      currentNodeId: gatewayId,
      linkId: dbLinkId,
      hopNumber: hopCount,
      title: `Gateway Upload: ${gatewayNode.code} → Dashboard`,
      description: `${gatewayNode.name} uploads the original SOS packet via HTTPS POST /api/sos.`,
      deliveryState: 'IN_TRANSIT',
    });

    steps.push({
      stepIndex: stepIdx++,
      type: 'delivered',
      fromNodeId: gatewayId,
      toNodeId: dashboardId,
      currentNodeId: dashboardId,
      linkId: dbLinkId,
      hopNumber: hopCount,
      title: 'Delivered to HopLink Dashboard',
      description: `SOS packet received by Dashboard with original sender (${sender.name}), ${hopCount} ${hopCount === 1 ? 'hop' : 'hops'}, and gateway ${gatewayNode.name}.`,
      deliveryState: 'DELIVERED',
    });

    return {
      steps,
      routeNodeIds: [...gatewayPath, dashboardId],
      gatewayNodeId: gatewayId,
      finalState: 'DELIVERED',
      hopCount,
      blockedAtNodeId: null,
      blockedReason: null,
      hasAlternateRoute: false,
    };
  }

  // No internet gateway reachable!
  // Find longest reachable path to show how far the packet traveled
  const furthestPath = reachablePaths.reduce(
    (best, curr) => (curr.length > best.length ? curr : best),
    [senderId]
  );

  for (let i = 0; i < furthestPath.length - 1; i++) {
    const fromId = furthestPath[i];
    const toId = furthestPath[i + 1];
    const fromNode = nodesMap.get(fromId)!;
    const toNode = nodesMap.get(toId)!;
    const linkId = findLinkId(links, fromId, toId);

    steps.push({
      stepIndex: stepIdx++,
      type: 'transmit',
      fromNodeId: fromId,
      toNodeId: toId,
      currentNodeId: fromId,
      linkId,
      hopNumber: i + 1,
      title: `Hop ${i + 1}: ${fromNode.code} → ${toNode.code}`,
      description: `${fromNode.name} forwards the SOS packet to ${toNode.name}.`,
      deliveryState: 'IN_TRANSIT',
    });

    steps.push({
      stepIndex: stepIdx++,
      type: 'receive',
      fromNodeId: fromId,
      toNodeId: toId,
      currentNodeId: toId,
      linkId,
      hopNumber: i + 1,
      title: `${toNode.name} Received Packet`,
      description: `${toNode.name} holds the packet in its local mesh queue.`,
      deliveryState: 'IN_TRANSIT',
    });
  }

  const lastNodeId = furthestPath[furthestPath.length - 1];
  const lastNode = nodesMap.get(lastNodeId)!;

  // Check if any neighbor of any visited node is offline (indicating a disconnected relay block)
  let offlineBlocker: SimNode | null = null;
  for (const visitedId of visited) {
    for (const link of links) {
      const otherId =
        link.from === visitedId ? link.to : link.to === visitedId ? link.from : null;
      if (!otherId) continue;
      const other = nodesMap.get(otherId);
      if (other && !other.online) {
        offlineBlocker = other;
        break;
      }
    }
    if (offlineBlocker) break;
  }

  if (offlineBlocker) {
    steps.push({
      stepIndex: stepIdx++,
      type: 'blocked',
      fromNodeId: lastNodeId,
      toNodeId: lastNodeId,
      currentNodeId: lastNodeId,
      linkId: null,
      hopNumber: furthestPath.length - 1,
      title: `Route Blocked at ${lastNode.name}`,
      description: `${offlineBlocker.name} is offline/disconnected. No alternate path to an internet gateway exists.`,
      deliveryState: 'BLOCKED',
    });

    return {
      steps,
      routeNodeIds: furthestPath,
      gatewayNodeId: null,
      finalState: 'BLOCKED',
      hopCount: furthestPath.length - 1,
      blockedAtNodeId: lastNodeId,
      blockedReason: `${offlineBlocker.name} is offline and no alternate route to a gateway exists.`,
      hasAlternateRoute: false,
    };
  }

  steps.push({
    stepIndex: stepIdx++,
    type: 'waiting',
    fromNodeId: lastNodeId,
    toNodeId: lastNodeId,
    currentNodeId: lastNodeId,
    linkId: null,
    hopNumber: furthestPath.length - 1,
    title: 'Waiting for Internet Gateway',
    description: `Packet reached ${lastNode.name}, but no reachable device has internet access. Packet is queued.`,
    deliveryState: 'WAITING_FOR_GATEWAY',
  });

  return {
    steps,
    routeNodeIds: furthestPath,
    gatewayNodeId: null,
    finalState: 'WAITING_FOR_GATEWAY',
    hopCount: furthestPath.length - 1,
    blockedAtNodeId: lastNodeId,
    blockedReason: 'No reachable device has internet connectivity.',
    hasAlternateRoute: false,
  };
}

export interface RecordedReplayModel {
  hasRecordedRoute: boolean;
  nodes: SimNode[];
  links: SimLink[];
  computation: RouteComputation;
}

/**
 * Builds a read-only visual replay model directly from an actual SosAlert's recorded hopPath.
 * Never fabricates intermediate nodes if hopPath is empty.
 */
export function buildRecordedReplayModel(alert: SosAlert): RecordedReplayModel {
  if (!Array.isArray(alert.hopPath) || alert.hopPath.length === 0) {
    return {
      hasRecordedRoute: false,
      nodes: [],
      links: [],
      computation: {
        steps: [],
        routeNodeIds: [],
        gatewayNodeId: null,
        finalState: 'READY',
        hopCount: alert.hopCount,
        blockedAtNodeId: null,
        blockedReason: null,
        hasAlternateRoute: false,
      },
    };
  }

  const totalPathNodes = alert.hopPath.length;
  const nodes: SimNode[] = [];
  const links: SimLink[] = [];
  const startX = 100;
  const endX = 650;
  const stepX = totalPathNodes > 1 ? (endX - startX) / (totalPathNodes - 1) : 0;

  for (let i = 0; i < totalPathNodes; i++) {
    const label = alert.hopPath[i];
    const isSender = i === 0;
    const isGateway = i === totalPathNodes - 1;
    const yOffset = i % 2 === 0 ? 230 : 185;

    nodes.push({
      id: `rec-node-${i}`,
      code: isSender ? 'A' : isGateway ? 'GW' : `R${i}`,
      name: label,
      role: isSender ? 'sender' : isGateway ? 'gateway' : 'relay',
      online: true,
      hasInternet: isGateway,
      x: totalPathNodes === 1 ? 300 : Math.round(startX + i * stepX),
      y: totalPathNodes === 1 ? 230 : yOffset,
      coverageRadius: 80,
    });
  }

  const dashboardNode: SimNode = {
    id: 'dashboard',
    code: 'DB',
    name: 'HopLink Dashboard',
    role: 'dashboard',
    online: true,
    hasInternet: true,
    x: 800,
    y: 230,
    coverageRadius: 0,
  };
  nodes.push(dashboardNode);

  for (let i = 0; i < totalPathNodes - 1; i++) {
    links.push({
      id: `rec-link-${i}`,
      from: `rec-node-${i}`,
      to: `rec-node-${i + 1}`,
    });
  }
  links.push({
    id: 'rec-link-db',
    from: `rec-node-${totalPathNodes - 1}`,
    to: 'dashboard',
  });

  const computation = computeSimulatedRoute(nodes, links, 'rec-node-0');
  // Preserve exact recorded hopCount from alert
  computation.hopCount = alert.hopCount;

  return {
    hasRecordedRoute: true,
    nodes,
    links,
    computation,
  };
}
