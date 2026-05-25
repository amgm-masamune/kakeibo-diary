import { db } from "@/lib/db";
import {
  newActivityTypeId,
  newPaymentLabelId,
  newProjectCategoryId,
} from "@/lib/domain/ids";
import type {
  ActivityType,
  PaymentLabel,
  ProjectCategory,
} from "@/lib/domain/types";

export async function seedIfEmpty(): Promise<void> {
  const d = db();
  const [typeCount, catCount, labelCount] = await Promise.all([
    d.activityTypes.count(),
    d.projectCategories.count(),
    d.paymentLabels.count(),
  ]);

  if (typeCount === 0) await d.activityTypes.bulkAdd(seedActivityTypes());
  if (catCount === 0) await d.projectCategories.bulkAdd(seedProjectCategories());
  if (labelCount === 0) await d.paymentLabels.bulkAdd(seedPaymentLabels());
}

function seedActivityTypes(): ActivityType[] {
  const life = newActivityTypeId();
  const sleep = newActivityTypeId();
  const breakfast = newActivityTypeId();
  const lunch = newActivityTypeId();
  const dinner = newActivityTypeId();
  const move = newActivityTypeId();
  const routine = newActivityTypeId();
  const payment = newActivityTypeId();
  return [
    { id: life, name: "生活", parentId: null, color: "#A8C9E5", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
    { id: sleep, name: "就寝", parentId: life, color: "#7AA0C0", icon: null, isSleep: true, isPayment: false, isUserDefined: false },
    { id: breakfast, name: "朝食", parentId: life, color: "#F2C879", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
    { id: lunch, name: "昼食", parentId: life, color: "#F5A65D", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
    { id: dinner, name: "夕食", parentId: life, color: "#E07D5D", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
    { id: routine, name: "ルーティーン", parentId: null, color: "#B5D6B2", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
    { id: move, name: "移動", parentId: null, color: "#9FB8D9", icon: null, isSleep: false, isPayment: false, isUserDefined: false },
    { id: payment, name: "支払い", parentId: null, color: "#D9A1C9", icon: null, isSleep: false, isPayment: true, isUserDefined: false },
  ];
}

function seedProjectCategories(): ProjectCategory[] {
  return [
    { id: newProjectCategoryId(), name: "旅行", parentId: null, color: "#7CC2EA", isUserDefined: false },
    { id: newProjectCategoryId(), name: "大学生活", parentId: null, color: "#B5D6B2", isUserDefined: false },
    { id: newProjectCategoryId(), name: "生活", parentId: null, color: "#A8C9E5", isUserDefined: false },
    { id: newProjectCategoryId(), name: "仕事", parentId: null, color: "#D9A1C9", isUserDefined: false },
  ];
}

function seedPaymentLabels(): PaymentLabel[] {
  const food = newPaymentLabelId();
  return [
    { id: food, name: "食費", parentId: null, color: "#F2C879", isUserDefined: false },
    { id: newPaymentLabelId(), name: "外食", parentId: food, color: "#E07D5D", isUserDefined: false },
    { id: newPaymentLabelId(), name: "交通費", parentId: null, color: "#9FB8D9", isUserDefined: false },
    { id: newPaymentLabelId(), name: "飲み物代", parentId: null, color: "#A8DBC9", isUserDefined: false },
    { id: newPaymentLabelId(), name: "娯楽", parentId: null, color: "#D9A1C9", isUserDefined: false },
    { id: newPaymentLabelId(), name: "インテリア", parentId: null, color: "#C9B889", isUserDefined: false },
  ];
}
