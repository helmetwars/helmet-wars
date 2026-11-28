export type VehicleKind = 'forklift';

export interface VehicleConfig {
  name: string;
  model: string;
  halfLength: number;
  halfWidth: number;
  height: number;
  maxSpeed: number;
  reverseSpeed: number;
  acceleration: number;
  braking: number;
  /** Speed lost per second when coasting. */
  drag: number;
  /** Radians per second at full steering. */
  turnRate: number;
}

export const VEHICLES: Record<VehicleKind, VehicleConfig> = {
  forklift: {
    name: 'forklift', model: 'hw_forklift', halfLength: 2.3, halfWidth: 1.2, height: 3.1,
    maxSpeed: 9, reverseSpeed: 5, acceleration: 8, braking: 20, drag: 6, turnRate: 1.9,
  },
};

/** How close (metres, from the vehicle's edge) a player must be to get in. */
export const VEHICLE_REACH = 1.8;
