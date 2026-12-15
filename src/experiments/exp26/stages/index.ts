import type { StageModule } from '../../../engine/stages';
import type { StageId } from '../content';
import { setupStage } from './s1Setup';
import { weighStage } from './weigh';
import { waterStage } from './s3Water';
import { heatStage } from './s4Heat';
import { transferStage } from './s5Transfer';
import { mixStage } from './s6Mix';
import { nextPlaceholder } from './sNext';

export const STAGES: Record<StageId, StageModule> = {
  setup: setupStage,
  m1: weighStage('m1'),
  m2: waterStage,
  heat: heatStage,
  transfer: transferStage,
  mix: mixStage,
  m3: weighStage('m3'),
  next: nextPlaceholder,
};
