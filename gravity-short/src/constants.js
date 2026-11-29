// Global video + simulation constants.
export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const DURATION = 40; // seconds
export const FRAMES = FPS * DURATION;

export const PT = 1.0;          // platform top surface height (m)
export const PLATFORM = 3.4;    // platform width/depth (m)
export const G0 = 9.81;         // Earth gravity (m/s^2)
export const SUBSTEP = 1 / 1200; // fixed physics substep (simulation seconds)
