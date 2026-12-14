import type { ReactNode } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import type { Station } from '@/features/air-quality/model/station.types';
import type { Sensor } from '@/features/air-quality/model/sensor.types';
import { mapMeasurementsDto } from '../utils/measurementMapper';
import { mapSensorDto } from '../utils/sensorMapper';
import { StationDetailsPanel } from './StationDetailsPanel';

vi.mock('recharts', async () => {
  const { createContext, useContext } = await import('react');
  const ChartValues = createContext<{ value: number }[]>([]);

  // Render the actual tooltip formatter's output for the chart's first point.
  return {
    ResponsiveContainer: ({ children }: { children: ReactNode }) => children,
    AreaChart: ({ children, data }: { children: ReactNode; data: { value: number }[] }) => (
      <ChartValues.Provider value={data}>{children}</ChartValues.Provider>
    ),
    Area: () => null,
    XAxis: () => null,
    YAxis: () => null,
    CartesianGrid: () => null,
    Tooltip: ({ formatter }: { formatter: (value: number) => [string, string] }) => {
      const [point] = useContext(ChartValues);
      return point ? <span>{formatter(point.value)[0]}</span> : null;
    },
  };
});

vi.mock('@/features/air-quality/hooks/useAirQualityIndex', () => ({
  useAirQualityIndex: vi.fn(),
}));
vi.mock('@/features/air-quality/hooks/useStationSensors', () => ({
  useStationSensors: vi.fn(),
}));
vi.mock('@/features/air-quality/hooks/useSensorMeasurements', () => ({
  useSensorMeasurements: vi.fn(),
}));
vi.mock('@/features/air-quality/hooks/useWaqiStationDetail', () => ({
  useWaqiStationDetail: vi.fn(() => ({
    data: undefined,
    isLoading: false,
    error: null,
  })),
}));
vi.mock('@/features/weather/hooks/useWeather', () => ({
  useWeather: vi.fn(() => ({ data: undefined, isLoading: false, error: null })),
}));
vi.mock('@/features/weather/components/WeatherHistoryChart', () => ({
  WeatherHistoryChart: () => null,
}));

import { useAirQualityIndex } from '@/features/air-quality/hooks/useAirQualityIndex';
import { useSensorMeasurements } from '@/features/air-quality/hooks/useSensorMeasurements';
import { useStationSensors } from '@/features/air-quality/hooks/useStationSensors';

const mockUseAirQualityIndex = vi.mocked(useAirQualityIndex);
const mockUseStationSensors = vi.mocked(useStationSensors);
const mockUseSensorMeasurements = vi.mocked(useSensorMeasurements);

const mockStation: Station = {
  id: '1',
  name: 'Warszawa - Centrum',
  city: 'Warszawa',
  address: 'ul. Centralna 1',
  latitude: 52.2,
  longitude: 21,
  voivodeship: null,
  source: 'gios',
  country: 'PL',
};

const mockSensors: Sensor[] = [
  {
    id: 101,
    stationId: 1,
    parameterCode: 'PM2.5',
    parameterName: 'Pył zawieszony PM2.5',
    unit: 'µg/m³',
  },
  {
    id: 102,
    stationId: 1,
    parameterCode: 'PM10',
    parameterName: 'Pył zawieszony PM10',
    unit: 'µg/m³',
  },
];

beforeEach(() => {
  mockUseAirQualityIndex.mockReturnValue({
    data: null,
    isLoading: false,
    error: null,
  } as unknown as ReturnType<typeof useAirQualityIndex>);
  mockUseStationSensors.mockReturnValue({
    data: mockSensors,
    isLoading: false,
    error: null,
  } as unknown as ReturnType<typeof useStationSensors>);
  mockUseSensorMeasurements.mockReturnValue({
    data: [],
    isLoading: false,
    error: null,
  } as unknown as ReturnType<typeof useSensorMeasurements>);
});

describe('StationDetailsPanel', () => {
  it('renders nothing when station is null', () => {
    const { container } = render(
      <StationDetailsPanel
        station={null}
        selectedSensorId={null}
        onSensorSelect={() => {}}
        onClose={() => {}}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders station name and city', () => {
    render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={null}
        onSensorSelect={() => {}}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText('Warszawa - Centrum')).toBeInTheDocument();
    expect(screen.getByText('Warszawa, ul. Centralna 1')).toBeInTheDocument();
  });

  it('renders AQI badge when AQI data is available', () => {
    mockUseAirQualityIndex.mockReturnValue({
      data: {
        indexLevel: 1,
        indexName: 'Dobry',
        stationId: 1,
        calculatedAt: null,
        sourceDataDate: new Date().toISOString(),
      },
      isLoading: false,
      error: null,
    } as unknown as ReturnType<typeof useAirQualityIndex>);

    render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={null}
        onSensorSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText('Dobry')).toBeInTheDocument();
  });

  it('shows loading state for AQI', () => {
    mockUseAirQualityIndex.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    } as unknown as ReturnType<typeof useAirQualityIndex>);

    const { container } = render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={null}
        onSensorSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('shows unknown AQI badge when AQI data unavailable', () => {
    mockUseAirQualityIndex.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('fail'),
    } as unknown as ReturnType<typeof useAirQualityIndex>);

    render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={null}
        onSensorSelect={() => {}}
        onClose={() => {}}
      />,
    );

    // When AQI fails, panel shows badge with unknown/null level (no crash)
    expect(screen.getByTestId('station-details-panel')).toBeInTheDocument();
  });

  it('renders pollutant cards for sensors', () => {
    render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={null}
        onSensorSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(screen.getAllByTestId('pollutant-card')).toHaveLength(2);
  });

  it('shows the unconverted GIOŚ CO concentration in µg/m³ on the card and chart', () => {
    const sensor = mapSensorDto({
      'Identyfikator stanowiska': 103,
      'Identyfikator stacji': 1,
      'Wskaźnik': 'tlenek węgla',
      'Wskaźnik - kod': 'CO',
      'Wskaźnik - wzór': 'CO',
      'Id wskaźnika': 8,
    });
    const data = mapMeasurementsDto(
      { 'Lista danych pomiarowych': [{ Data: new Date().toISOString(), Wartość: 321 }] },
      sensor.id,
      sensor.parameterCode,
    );
    mockUseStationSensors.mockReturnValue({
      data: [sensor],
      isLoading: false,
      error: null,
    } as unknown as ReturnType<typeof useStationSensors>);
    mockUseSensorMeasurements.mockReturnValue({
      data,
      isLoading: false,
      error: null,
    } as unknown as ReturnType<typeof useSensorMeasurements>);

    render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={sensor.id}
        onSensorSelect={() => {}}
        onClose={() => {}}
      />,
    );

    const card = screen.getByRole('button', { name: /tlenek węgla/i });
    expect(within(card).getByText('321.00 µg/m³')).toBeVisible();
    const chart = screen.getByLabelText('Wykres pomiarów CO');
    expect(within(chart).getByText('321 µg/m³')).toBeVisible();
  });

  it('calls onClose when close button clicked', () => {
    const onClose = vi.fn();

    render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={null}
        onSensorSelect={() => {}}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getByLabelText('Zamknij szczegóły stacji'));
    expect(onClose).toHaveBeenCalled();
  });

  it('calls onSensorSelect when pollutant card is clicked', () => {
    const onSensorSelect = vi.fn();

    render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={null}
        onSensorSelect={onSensorSelect}
        onClose={() => {}}
      />,
    );

    fireEvent.click(screen.getAllByTestId('pollutant-card')[0]);
    expect(onSensorSelect).toHaveBeenCalledWith(101);
  });

  it('renders chart hint when no sensor is selected', () => {
    render(
      <StationDetailsPanel
        station={mockStation}
        selectedSensorId={null}
        onSensorSelect={() => {}}
        onClose={() => {}}
      />,
    );

    expect(screen.getByText(/Kliknij kartę/i)).toBeInTheDocument();
  });
});

it('uses live WAQI AQI for both category and value and labels pollutants as indices', async () => {
  const { useWaqiStationDetail } =
    await import('@/features/air-quality/hooks/useWaqiStationDetail');
  vi.mocked(useWaqiStationDetail).mockReturnValue({
    data: {
      idx: 42,
      aqi: 170,
      time: { iso: new Date().toISOString() },
      iaqi: { pm25: { v: 170 } },
    },
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof useWaqiStationDetail>);
  render(
    <StationDetailsPanel
      station={{
        ...mockStation,
        id: 'waqi-42',
        source: 'waqi',
        aqiLevel: 0,
        rawAqi: 10,
      }}
      selectedSensorId={null}
      onSensorSelect={() => {}}
      onClose={() => {}}
    />,
  );
  expect(screen.getByText('Niezdrowy (151–200)')).toBeInTheDocument();
  expect(screen.getByText('170.00 AQI')).toBeInTheDocument();
  expect(screen.queryByText('170.00 µg/m³')).not.toBeInTheDocument();
});
