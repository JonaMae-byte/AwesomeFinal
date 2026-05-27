import { ROUTES } from '../utils';

/** Param list for the customer ordering stack (kept separate to avoid import cycles). */
export type UserStackParamList = {
  [ROUTES.ORDERING]: undefined;
  [ROUTES.CART]: undefined;
  [ROUTES.CHECKOUT_REVIEW]: { promoDiscount?: number } | undefined;
  [ROUTES.MY_ORDERS]: undefined;
  [ROUTES.ORDER_DETAIL]: { orderId: number };
  [ROUTES.PROFILE]: undefined;
};
