/**
 * Mistake tags. These ids are stored in the attempt record (future sync payload) and power the
 * teacher's "common mistakes" view, so never rename one — add a new id instead.
 * Human-readable explanations live in the experiment's locale files (`mistake.<id>.title/why`).
 */

export const MISTAKES = {
  missing_screen: { category: 'procedure', effect: 'high' },
  wrong_placement: { category: 'procedure', effect: 'none' },
  balance_misread: { category: 'readings', effect: 'varies' },
  overfill: { category: 'procedure', effect: 'high' },
  underfill: { category: 'procedure', effect: 'high' },
  early_transfer: { category: 'procedure', effect: 'low' },
  steady_not_checked: { category: 'procedure', effect: 'none' },
  late_stopwatch: { category: 'procedure', effect: 'low' },
  splash: { category: 'procedure', effect: 'high' },
  spill: { category: 'procedure', effect: 'high' },
  slow_transfer: { category: 'procedure', effect: 'low' },
  poor_stirring: { category: 'procedure', effect: 'low' },
  lid_off: { category: 'procedure', effect: 'low' },
  parallax: { category: 'readings', effect: 'varies' },
  reading_error: { category: 'readings', effect: 'varies' },
  missed_reading: { category: 'readings', effect: 'none' },
  short_cooling: { category: 'graph', effect: 'varies' },
  graph_rise_points: { category: 'graph', effect: 'varies' },
  graph_theta1_wrong: { category: 'graph', effect: 'varies' },
  no_cooling_correction: { category: 'graph', effect: 'low' },
  calc_error: { category: 'calculation', effect: 'varies' },
  error_calc_error: { category: 'calculation', effect: 'none' },
  table_error: { category: 'calculation', effect: 'none' },
  // latent heat of fusion of ice (sheet 28)
  missing_supports: { category: 'procedure', effect: 'low' },
  wet_ice: { category: 'procedure', effect: 'high' },
  floating_ice: { category: 'procedure', effect: 'low' },
  ice_too_fast: { category: 'procedure', effect: 'low' },
  unbalanced_range: { category: 'procedure', effect: 'varies' },
  dew_on_wall: { category: 'procedure', effect: 'varies' },
  theta2_early: { category: 'readings', effect: 'varies' },
  theta2_late: { category: 'readings', effect: 'low' },
  // dew point (sheet 30)
  fan_on: { category: 'procedure', effect: 'low' },
  no_reference: { category: 'procedure', effect: 'varies' },
  breath_fog: { category: 'readings', effect: 'high' },
  film_not_yet: { category: 'readings', effect: 'high' },
  film_late: { category: 'readings', effect: 'low' },
  clear_early: { category: 'readings', effect: 'low' },
  clear_late: { category: 'readings', effect: 'high' },
  // metre bridge (sheet 33; the circuit sheets reuse these)
  wiring_error: { category: 'procedure', effect: 'none' },
  swapped_gaps: { category: 'procedure', effect: 'high' },
  no_protection: { category: 'procedure', effect: 'none' },
  galvo_slam: { category: 'procedure', effect: 'none' },
  jockey_dragged: { category: 'procedure', effect: 'varies' },
  cell_left_on: { category: 'procedure', effect: 'low' },
  balance_near_end: { category: 'readings', effect: 'varies' },
  off_balance: { category: 'readings', effect: 'varies' },
  graph_line_off: { category: 'graph', effect: 'varies' },
  graph_misread: { category: 'graph', effect: 'varies' },
  // dry cell V–I (sheet 32)
  key_held: { category: 'procedure', effect: 'high' },
  meter_reversed: { category: 'procedure', effect: 'none' },
  meter_overload: { category: 'procedure', effect: 'none' },
  start_low_R: { category: 'procedure', effect: 'low' },
  uneven_steps: { category: 'readings', effect: 'varies' },
  // temperature coefficient α (sheet 34)
  coil_lagging: { category: 'readings', effect: 'high' },
  temp_changing: { category: 'readings', effect: 'varies' },
  // optical bench (sheet 22)
  parallax_left: { category: 'readings', effect: 'varies' },
  eye_too_close: { category: 'procedure', effect: 'low' },
  // method of cooling (sheet 27)
  not_hanging: { category: 'procedure', effect: 'low' },
  unequal_volume: { category: 'procedure', effect: 'varies' },
  fan_changed: { category: 'procedure', effect: 'high' },
  fan_off: { category: 'procedure', effect: 'low' },
  tangent_off: { category: 'graph', effect: 'varies' },
  // constant-volume gas (sheet 25)
  gas_lagging: { category: 'readings', effect: 'high' },
  off_mark: { category: 'readings', effect: 'varies' },
  mercury_in_capillary: { category: 'procedure', effect: 'high' },
  // latent heat of vaporisation (sheet 29)
  wet_steam: { category: 'procedure', effect: 'high' },
  jet_drops: { category: 'procedure', effect: 'high' },
  boil_over: { category: 'procedure', effect: 'high' },
  // Searle's thermal conductivity (sheet 31)
  no_mercury: { category: 'procedure', effect: 'high' },
  not_steady: { category: 'readings', effect: 'varies' },
  level_falling: { category: 'procedure', effect: 'varies' },
  head_out_of_range: { category: 'procedure', effect: 'low' },
  d_metre_rule: { category: 'readings', effect: 'low' },
  // spectrometer (sheets 21(i), 21(ii))
  crosswires_blurred: { category: 'procedure', effect: 'low' },
  telescope_unfocused: { category: 'procedure', effect: 'varies' },
  not_parallel: { category: 'procedure', effect: 'varies' },
  slit_wide: { category: 'procedure', effect: 'low' },
  table_not_level: { category: 'procedure', effect: 'low' },
  crosswire_off: { category: 'readings', effect: 'varies' },
  not_min_deviation: { category: 'procedure', effect: 'varies' },
} as const satisfies Record<
  string,
  { category: Category; effect: 'high' | 'low' | 'varies' | 'none' }
>;

export type Category = 'procedure' | 'readings' | 'graph' | 'calculation' | 'viva';
export type MistakeTag = keyof typeof MISTAKES;
export const MISTAKE_TAGS = Object.keys(MISTAKES) as MistakeTag[];

export interface MistakeEvent {
  tag: MistakeTag;
  /** simulated time, s */
  t: number;
  /** optional numeric detail (e.g. degrees of parallax, seconds late) */
  detail?: number;
}
