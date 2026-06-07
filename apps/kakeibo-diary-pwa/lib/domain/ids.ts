import { v4 as uuid } from "uuid";
import type {
  ActivityId,
  ActivityPresetId,
  ActivityTypeId,
  DailyId,
  PaymentLabelId,
  PaymentMethodId,
  ProjectCategoryId,
  ProjectId,
  SeparatorId,
  TagId,
} from "./types";

export const newActivityId = (): ActivityId => uuid() as ActivityId;
export const newProjectId = (): ProjectId => uuid() as ProjectId;
export const newDailyId = (): DailyId => uuid() as DailyId;
export const newTagId = (): TagId => uuid() as TagId;
export const newActivityTypeId = (): ActivityTypeId => uuid() as ActivityTypeId;
export const newProjectCategoryId = (): ProjectCategoryId => uuid() as ProjectCategoryId;
export const newPaymentLabelId = (): PaymentLabelId => uuid() as PaymentLabelId;
export const newSeparatorId = (): SeparatorId => uuid() as SeparatorId;
export const newPaymentMethodId = (): PaymentMethodId => uuid() as PaymentMethodId;
export const newActivityPresetId = (): ActivityPresetId => uuid() as ActivityPresetId;
