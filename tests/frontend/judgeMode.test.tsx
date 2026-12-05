import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { App } from '../../client/src/App';
import { SosAlert } from '../../client/src/types/alert';
import { SCENARIOS } from '../../client/src/features/judge/scenarios';
import {
  buildRecordedReplayModel,
  computeSimulatedRoute,
} from '../../client/src/features/judge/routeEngine';

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="mock-map-container">{children}</div>
  ),
  TileLayer: () => <div data-testid="mock-tile-layer" />,
  Marker: React.forwardRef<HTMLDivElement, { children: React.ReactNode }>(
    ({ children }, _ref) => <div data-testid="mock-map-marker">{children}</div>
  ),
  Popup: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useMap: () => ({
    setView: vi.fn(),
    fitBounds: vi.fn(),
    getZoom: () => 12,
  }),
}));

const SAMPLE_REAL_ALERTS: SosAlert[] = [
  {
    packetId: 'real-pkt-1',
    senderNodeId: 'real-node-a',
    senderName: 'Real Phone A',
    message: 'Real emergency at market',
    hopCount: 3,
    hopPath: ['Real Phone A', 'Real Phone B', 'Real Phone C', 'Real Phone D'],
    gatewayNodeId: 'real-node-d',
    gatewayName: 'Real Phone D',
    createdAtMs: 1764935000000,
    uploadedAtMs: 1764935004500,
    latitude: 12.9592,
    longitude: 77.5742,
    accuracyMeters: null,
    normalizedLatitude: 12.9592,
    normalizedLongitude: 77.5742,
    locationSource: 'explicit',
    receivedAtMs: 1764935005000,
  },
  {
    packetId: 'real-pkt-empty-path',
    senderNodeId: 'real-node-x',
    senderName: 'Real Phone X',
    message: 'Alert without hopPath or GPS',
    hopCount: 0,
    hopPath: [],
    gatewayNodeId: 'real-node-gw',
    gatewayName: 'Real GW',
    createdAtMs: 1764935010000,
    uploadedAtMs: 1764935012000,
    latitude: null,
    longitude: null,
    accuracyMeters: null,
    normalizedLatitude: null,
    normalizedLongitude: null,
    locationSource: null,
    receivedAtMs: 1764935013000,
  },
  {
    packetId: 'real-pkt-nogps',
    senderNodeId: 'real-node-y',
    senderName: 'Real Phone Y',
    message: 'No GPS but has route',
    hopCount: 1,
    hopPath: ['Real Phone Y', 'Real GW'],
    gatewayNodeId: 'real-node-gw',
    gatewayName: 'Real GW',
    createdAtMs: 1764935020000,
    uploadedAtMs: 1764935022000,
    latitude: null,
    longitude: null,
    accuracyMeters: null,
    normalizedLatitude: null,
    normalizedLongitude: null,
    locationSource: null,
    receivedAtMs: 1764935023000,
  },
];

describe('Judge Mode Route Engine & Recorded Replay', () => {
  it('computes direct, one-hop, multi-hop, branching, no-gateway, and blocked scenarios accurately', () => {
    // Direct
    const direct = computeSimulatedRoute(
      SCENARIOS.direct.nodes,
      SCENARIOS.direct.links,
      'node-a'
    );
    expect(direct.finalState).toBe('DELIVERED');
    expect(direct.hopCount).toBe(0);
    expect(direct.gatewayNodeId).toBe('node-a');

    // One-hop
    const oneHop = computeSimulatedRoute(
      SCENARIOS.one_hop.nodes,
      SCENARIOS.one_hop.links,
      'node-a'
    );
    expect(oneHop.finalState).toBe('DELIVERED');
    expect(oneHop.hopCount).toBe(1);
    expect(oneHop.gatewayNodeId).toBe('node-b');

    // Multi-hop
    const multiHop = computeSimulatedRoute(
      SCENARIOS.multi_hop.nodes,
      SCENARIOS.multi_hop.links,
      'node-a'
    );
    expect(multiHop.finalState).toBe('DELIVERED');
    expect(multiHop.hopCount).toBe(3);
    expect(multiHop.gatewayNodeId).toBe('node-d');
    expect(multiHop.routeNodeIds).toEqual([
      'node-a',
      'node-b',
      'node-c',
      'node-d',
      'dashboard',
    ]);

    // Branching: selects one valid route via B; if B goes offline, reroutes via C
    const branching1 = computeSimulatedRoute(
      SCENARIOS.branching.nodes,
      SCENARIOS.branching.links,
      'node-a'
    );
    expect(branching1.finalState).toBe('DELIVERED');
    expect(branching1.routeNodeIds).toEqual(['node-a', 'node-b', 'node-d', 'dashboard']);

    const branchingBOffline = SCENARIOS.branching.nodes.map((n) =>
      n.id === 'node-b' ? { ...n, online: false } : n
    );
    const branching2 = computeSimulatedRoute(
      branchingBOffline,
      SCENARIOS.branching.links,
      'node-a'
    );
    expect(branching2.finalState).toBe('DELIVERED');
    expect(branching2.routeNodeIds).toEqual(['node-a', 'node-c', 'node-d', 'dashboard']);

    // No gateway: never falsely delivered
    const noGw = computeSimulatedRoute(
      SCENARIOS.no_gateway.nodes,
      SCENARIOS.no_gateway.links,
      'node-a'
    );
    expect(noGw.finalState).toBe('WAITING_FOR_GATEWAY');
    expect(noGw.gatewayNodeId).toBeNull();

    // Relay disconnected: blocked
    const blocked = computeSimulatedRoute(
      SCENARIOS.relay_disconnected.nodes,
      SCENARIOS.relay_disconnected.links,
      'node-a'
    );
    expect(blocked.finalState).toBe('BLOCKED');
    expect(blocked.blockedAtNodeId).toBe('node-a');
  });

  it('builds recorded route replay without inventing missing hopPath', () => {
    const validReplay = buildRecordedReplayModel(SAMPLE_REAL_ALERTS[0]);
    expect(validReplay.hasRecordedRoute).toBe(true);
    expect(validReplay.nodes.map((n) => n.name)).toEqual([
      'Real Phone A',
      'Real Phone B',
      'Real Phone C',
      'Real Phone D',
      'HopLink Dashboard',
    ]);
    expect(validReplay.computation.hopCount).toBe(3);

    const emptyReplay = buildRecordedReplayModel(SAMPLE_REAL_ALERTS[1]);
    expect(emptyReplay.hasRecordedRoute).toBe(false);
    expect(emptyReplay.nodes).toHaveLength(0);
    expect(emptyReplay.computation.steps).toHaveLength(0);
  });
});

describe('Judge Mode UI & Integration', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'POST') {
        throw new Error('Judge Mode must never POST mock data to backend');
      }
      if (url === '/api/health') {
        return new Response(
          JSON.stringify({ ok: true, status: 'healthy', database: 'connected' }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ alerts: SAMPLE_REAL_ALERTS }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('navigates to Judge Mode, runs scenarios & playback controls, switches to Real Replay, and cleans up on exit', async () => {
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('nav-tab-judge')).toBeInTheDocument();
    });

    // Navigate to Judge Mode
    fireEvent.click(screen.getByTestId('nav-tab-judge'));
    expect(screen.getByTestId('judge-mode-page')).toBeInTheDocument();

    // Primary multi-hop scenario is loaded by default
    expect(screen.getByTestId('hop-counter-text')).toHaveTextContent('Hop 0 / 3');

    // Switch scenarios
    fireEvent.click(screen.getByTestId('scenario-btn-no_gateway'));
    expect(screen.getByTestId('hop-counter-text')).toHaveTextContent('Hop 0 / 2');

    // Step forward, step backward, play, pause, resume, replay, speed
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByTestId('animation-status-text')).not.toHaveTextContent('Ready to start');

    fireEvent.click(screen.getByRole('button', { name: 'Previous step' }));
    expect(screen.getByTestId('hop-counter-text')).toHaveTextContent('Hop 0 / 2');

    // Jump through to end of no_gateway -> WAITING FOR GATEWAY
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(screen.getByTestId('inspector-delivery-state')).toHaveTextContent('WAITING FOR GATEWAY');

    // Speed change
    fireEvent.click(screen.getByRole('button', { name: '2x' }));

    // Play / Pause / Resume / Replay
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));

    // Switch to Real SOS Route Replay
    fireEvent.click(screen.getByTestId('mode-btn-replay'));
    expect(screen.getByTestId('real-alert-option-real-pkt-1')).toBeInTheDocument();

    // Valid GPS with null accuracy still shows GPS available
    expect(screen.getByText(/12\.9592, 77\.5742/)).toBeInTheDocument();
    expect(screen.getByText(/Accuracy unavailable/i)).toBeInTheDocument();

    // Select alert with empty hopPath -> shows Recorded route unavailable
    fireEvent.click(screen.getByTestId('real-alert-option-real-pkt-empty-path'));
    expect(screen.getByText('Recorded route unavailable')).toBeInTheDocument();

    // Select alert with null GPS but valid route -> still replays recorded route
    fireEvent.click(screen.getByTestId('real-alert-option-real-pkt-nogps'));
    expect(screen.getByText('GPS location unavailable')).toBeInTheDocument();
    expect(screen.getByTestId('hop-counter-text')).toHaveTextContent('Hop 0 / 1');

    // Switch back to Command Map: cleans up animation & preserves only real alerts
    fireEvent.click(screen.getByTestId('nav-tab-operations'));
    expect(cancelSpy).toHaveBeenCalled();
    expect(screen.getByTestId('feed-item-real-pkt-1')).toBeInTheDocument();

    // Verify no POST calls were ever made by Judge Mode
    const postCalls = fetchMock.mock.calls.filter(
      (call) => (call[1] as RequestInit | undefined)?.method === 'POST'
    );
    expect(postCalls).toHaveLength(0);
  });

  it('toggles Judge Map Demo on Command Map & SOS Feed without touching backend data', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('toggle-judge-map-demo')).toBeInTheDocument();
    });

    // Enable Judge Map Demo
    fireEvent.click(screen.getByTestId('toggle-judge-map-demo'));
    expect(screen.getByTestId('judge-demo-banner')).toBeInTheDocument();
    expect(screen.getByTestId('feed-item-judge-demo-001')).toBeInTheDocument();
    expect(screen.getByTestId('feed-item-judge-demo-005')).toBeInTheDocument();

    // Disable Judge Map Demo -> returns to real alerts
    fireEvent.click(screen.getByTestId('toggle-judge-map-demo'));
    expect(screen.queryByTestId('judge-demo-banner')).not.toBeInTheDocument();
    expect(screen.getByTestId('feed-item-real-pkt-1')).toBeInTheDocument();
  });
});
