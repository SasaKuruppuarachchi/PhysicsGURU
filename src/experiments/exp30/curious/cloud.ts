/** Rising air cools, and its dew point falls a little too: puffy clouds begin about this many metres
 * up for every °C between the two at the ground (University of British Columbia, ATSC 113). */
export const M_PER_C = 125;
/** the day of the "What if…?" tests, °C */
export const AIR = 29;
export const cloudBase = (dew: number, air = AIR): number => M_PER_C * (air - dew);
