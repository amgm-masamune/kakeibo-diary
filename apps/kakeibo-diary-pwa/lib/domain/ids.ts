import { v4 as uuid } from "uuid";
import type {
  ActivityId,
  ActivityPresetId,
  ActivityTypeId,
  DailyId,
  DailySeparatorId,
  PaymentLabelId,
  PaymentMethodId,
  ProjectCategoryId,
  ProjectId,
  TagId,
} from "./types";

export const newActivityId = (): ActivityId => uuid() as ActivityId;
export const newProjectId = (): ProjectId => uuid() as ProjectId;
export const newDailyId = (): DailyId => uuid() as DailyId;
export const newTagId = (): TagId => uuid() as TagId;
export const newActivityTypeId = (): ActivityTypeId => uuid() as ActivityTypeId;
export const newProjectCategoryId = (): ProjectCategoryId => uuid() as ProjectCategoryId;
export const newPaymentLabelId = (): PaymentLabelId => uuid() as PaymentLabelId;
export const newDailySeparatorId = (): DailySeparatorId => uuid() as DailySeparatorId;
export const newPaymentMethodId = (): PaymentMethodId => uuid() as PaymentMethodId;
export const newActivityPresetId = (): ActivityPresetId => uuid() as ActivityPresetId;
