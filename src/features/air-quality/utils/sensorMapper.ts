import type { SensorDto } from '../api/gios.dto';
import type { Sensor } from '../model/sensor.types';

const UNIT_MAP: Record<string, string> = {
  'PM2.5': 'µg/m³',
  PM10: 'µg/m³',
  NO2: 'µg/m³',
  O3: 'µg/m³',
  SO2: 'µg/m³',
  // GIOŚ's API returns CO in µg/m³, just like the other concentrations.
  CO: 'µg/m³',
};

export function resolveUnit(paramCode: string): string {
  return UNIT_MAP[paramCode] ?? '';
}

export function mapSensorDto(dto: SensorDto): Sensor {
  const paramCode = dto['Wskaźnik - kod'];
  return {
    id: dto['Identyfikator stanowiska'],
    stationId: dto['Identyfikator stacji'],
    parameterCode: paramCode,
    parameterName: dto['Wskaźnik'],
    unit: resolveUnit(paramCode),
  };
}

export function mapSensorListDto(dtos: SensorDto[], _stationId: string): Sensor[] {
  return dtos.map(mapSensorDto);
}
