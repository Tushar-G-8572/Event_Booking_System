export const calculateTotal = (unitPrice, tickets) =>
  Math.round((Number(unitPrice) * Number(tickets) + Number.EPSILON) * 100) /
  100;
