import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { App } from '../../client/src/App';
import { SosAlert } from '../../client/src/types/alert';

const mockSetView = vi.fn();
const mockFitBounds = vi.fn();
const mockOpenPopup = vi.fn();

vi.mock('react-leaflet', () => {
  return {
    MapContainer: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="mock-map-container">{children}</div>
    ),
    TileLayer: () => <div data-testid="mock-tile-layer" />,
    Marker: React.forwardRef<HTMLDivElement, { position: [number, number]; children: React.ReactNode }>(
      ({ position, children }, _ref) => (
        <div
          data-testid="mock-map-marker"
          data-lat={position[0]}
          data-lng={position[1]}
        >
          {children}
        </div>
      )
    ),
    Popup: ({ children }: { children: React.ReactNode }) => (
      <div data-testid="mock-map-popup">{children}</div>
    ),
    useMap: () => ({
      setView: mockSetView,
      fitBounds: mockFitBounds,
      getZoom: () => 12,
    }),
  };
});

function makeAlert(overrides: Partial<SosAlert> = {}): SosAlert {
  return {
    packetId: 'pkt-1',
    senderNodeId: 'node-a',
    senderName: 'Phone A',
    message: 'Trapped under rubble',
    hopCount: 3,
    hopPath: ['Phone A', 'Phone B', 'Phone C', 'Phone D'],
    gatewayNodeId: 'node-d',
    gatewayName: 'Phone D',
    createdAtMs: 1764935000000,
    uploadedAtMs: 1764935004500,
    latitude: 12.9592,
    longitude: 77.5742,
    accuracyMeters: 12,
    normalizedLatitude: 12.9592,
    normalizedLongitude: 77.5742,
    locationSource: 'explicit',
    receivedAtMs: 1764935005000,
    ...overrides,
  };
}

describe('HopLink Frontend Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockOpenPopup.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('1, 2, 3, 4, 5: renders alerts, keeps no-GPS alerts visible, plots valid/null-accuracy/LOC markers', async () => {
    const alerts: SosAlert[] = [
      makeAlert({
        packetId: 'pkt-explicit',
        senderName: 'Sender Explicit',
        latitude: 12.9592,
        longitude: 77.5742,
        accuracyMeters: null,
        normalizedLatitude: 12.9592,
        normalizedLongitude: 77.5742,
        locationSource: 'explicit',
      }),
      makeAlert({
        packetId: 'pkt-loc',
        senderName: 'Sender LOC',
        message: 'Help LOC:12.971600,77.594600|cached',
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        normalizedLatitude: 12.9716,
        normalizedLongitude: 77.5946,
        locationSource: 'loc_text',
      }),
      makeAlert({
        packetId: 'pkt-nogps',
        senderName: 'Sender NoGPS',
        message: 'No GPS signal here',
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        normalizedLatitude: null,
        normalizedLongitude: null,
        locationSource: null,
      }),
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === '/api/health') {
          return new Response(
            JSON.stringify({ ok: true, status: 'healthy', database: 'connected' }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ alerts }), { status: 200 });
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('feed-item-pkt-explicit')).toBeInTheDocument();
    });

    // 2. Messages without GPS remain visible
    expect(screen.getByTestId('feed-item-pkt-nogps')).toBeInTheDocument();
    expect(screen.getByTestId('feed-item-pkt-loc')).toBeInTheDocument();

    // 3, 4, 5: Exactly 2 markers created (explicit with null accuracy + LOC fallback; no marker for NoGPS)
    const markers = screen.getAllByTestId('mock-map-marker');
    expect(markers).toHaveLength(2);
    expect(markers[0]).toHaveAttribute('data-lat', '12.9592');
    expect(markers[0]).toHaveAttribute('data-lng', '77.5742');
    expect(markers[1]).toHaveAttribute('data-lat', '12.9716');
    expect(markers[1]).toHaveAttribute('data-lng', '77.5946');
    expect(screen.getAllByText(/Accuracy unavailable/i).length).toBeGreaterThan(0);
  });

  it('6 & 7: clicking geolocated alert focuses map; clicking no-GPS alert opens details without moving map', async () => {
    const alerts: SosAlert[] = [
      makeAlert({
        packetId: 'pkt-geo',
        senderName: 'Geo Sender',
        latitude: 12.9592,
        longitude: 77.5742,
        normalizedLatitude: 12.9592,
        normalizedLongitude: 77.5742,
      }),
      makeAlert({
        packetId: 'pkt-nogeo',
        senderName: 'NoGeo Sender',
        message: 'Blind SOS',
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        normalizedLatitude: null,
        normalizedLongitude: null,
        locationSource: null,
      }),
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === '/api/health') {
          return new Response(
            JSON.stringify({ ok: true, status: 'healthy', database: 'connected' }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ alerts }), { status: 200 });
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('feed-item-pkt-nogeo')).toBeInTheDocument();
    });

    // Click alert without location
    fireEvent.click(screen.getByTestId('feed-item-pkt-nogeo'));
    expect(screen.getByTestId('alert-detail-panel')).toHaveTextContent('NoGeo Sender');
    expect(screen.getByTestId('alert-detail-panel')).toHaveTextContent('Blind SOS');
    expect(mockSetView).not.toHaveBeenCalled();

    // Click alert with location
    fireEvent.click(screen.getByTestId('feed-item-pkt-geo'));
    expect(screen.getByTestId('alert-detail-panel')).toHaveTextContent('Geo Sender');
    expect(mockSetView).toHaveBeenCalledWith([12.9592, 77.5742], 15, { animate: true });
  });

  it('8, 9, 10: updates feed with new alerts, deduplicates packetIds, and preserves data on polling failure', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    let callCount = 0;
    const firstBatch = [
      makeAlert({ packetId: 'pkt-1', senderName: 'Alpha' }),
      makeAlert({ packetId: 'pkt-1', senderName: 'Alpha Duplicate' }),
    ];
    const secondBatch = [
      makeAlert({ packetId: 'pkt-2', senderName: 'Bravo' }),
      makeAlert({ packetId: 'pkt-1', senderName: 'Alpha' }),
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === '/api/health') {
          if (callCount >= 2) {
            throw new Error('Network down');
          }
          return new Response(
            JSON.stringify({ ok: true, status: 'healthy', database: 'connected' }),
            { status: 200 }
          );
        }

        if (callCount === 0) {
          return new Response(JSON.stringify({ alerts: firstBatch }), { status: 200 });
        }
        if (callCount === 1) {
          return new Response(JSON.stringify({ alerts: secondBatch }), { status: 200 });
        }
        throw new Error('Network down');
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('feed-item-pkt-1')).toBeInTheDocument();
    });

    // 9. Duplicate packetId in initial response should render only once
    expect(screen.getAllByTestId('feed-item-pkt-1')).toHaveLength(1);

    // 8. Advance 2s to trigger next poll with new alert
    callCount = 1;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2050);
    });

    await waitFor(() => {
      expect(screen.getByTestId('feed-item-pkt-2')).toBeInTheDocument();
    });

    // 10. Advance 2s to trigger failing poll — existing alerts must remain visible
    callCount = 2;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2050);
    });

    await waitFor(() => {
      expect(screen.getByTestId('backend-status-badge')).toHaveTextContent('Backend Disconnected');
    });
    expect(screen.getByTestId('feed-item-pkt-1')).toBeInTheDocument();
    expect(screen.getByTestId('feed-item-pkt-2')).toBeInTheDocument();
  });

  it('shows Backend Disconnected when API returns HTML instead of JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response('<!doctype html><html><body>SPA</body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' },
        });
      })
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('backend-status-badge')).toHaveTextContent('Backend Disconnected');
    });
  });

  it('dismisses an individual alert and clears the queue via DELETE endpoints', async () => {
    const alerts: SosAlert[] = [
      makeAlert({ packetId: 'clr-1', senderName: 'Alpha' }),
      makeAlert({ packetId: 'clr-2', senderName: 'Bravo' }),
    ];

    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'DELETE') {
        return new Response(JSON.stringify({ ok: true, clearedCount: 1 }), { status: 200 });
      }
      if (url === '/api/health') {
        return new Response(
          JSON.stringify({ ok: true, status: 'healthy', database: 'connected' }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ alerts }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByTestId('feed-item-clr-1')).toBeInTheDocument();
    });

    // Dismiss single alert
    fireEvent.click(screen.getByTestId('dismiss-alert-clr-1'));
    await waitFor(() => {
      expect(screen.queryByTestId('feed-item-clr-1')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/sos/clr-1',
      expect.objectContaining({ method: 'DELETE' })
    );

    // Clear entire queue with confirmation
    fireEvent.click(screen.getByTestId('clear-queue-btn'));
    fireEvent.click(screen.getByTestId('confirm-clear-queue-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('feed-item-clr-2')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/sos',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
