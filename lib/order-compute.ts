export function computeStatus(order: {
  returnedDate: Date | null;
  dishQuantity: number;
  dishReturned: number;
  bowlQuantity: number;
  bowlReturned: number;
  advance: number;
  total: number;
  orderDate: Date;
  date: Date;
}) {
  const dishPending = order.dishQuantity - order.dishReturned;
  const bowlPending = order.bowlQuantity - order.bowlReturned;
  const balanceDue = order.total - order.advance;

  const now = new Date();
  const endDate = order.returnedDate ?? now;
  const startDate = order.orderDate;
  const durationDays = Math.max(
    0,
    Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)),
  );

  let status: string;
  if (order.returnedDate === null && (dishPending > 0 || bowlPending > 0)) {
    status = "ACTIVE / OUT";
  } else if (
    (order.dishReturned > 0 || order.bowlReturned > 0) &&
    (dishPending > 0 || bowlPending > 0)
  ) {
    status = "PARTIAL RETURN";
  } else if (dishPending === 0 && bowlPending === 0 && balanceDue > 0) {
    status = "RETURNED (UNPAID)";
  } else if (dishPending === 0 && bowlPending === 0 && balanceDue <= 0) {
    status = "COMPLETED / SETTLED";
  } else {
    status = "ACTIVE / OUT";
  }

  return { status, dishPending, bowlPending, balanceDue, durationDays };
}
