import type { CustomerOrder } from '../app/api/orderSync';

export type TrackStepState = 'done' | 'current' | 'upcoming' | 'cancelled';

export interface TrackStep {
  id: string;
  label: string;
  description: string;
  state: TrackStepState;
}

export function formatOrderStatus(status: string): string {
  const s = status.trim().toLowerCase().replace(/_/g, ' ');
  if (s === 'awaiting payment') return 'Awaiting payment';
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatPaymentStatus(status: string | null | undefined): string {
  if (!status) return '—';
  const s = status.toLowerCase();
  if (s === 'paid') return 'Paid';
  if (s === 'unpaid') return 'Unpaid';
  if (s === 'awaiting_payment') return 'Awaiting payment';
  if (s === 'processing') return 'Processing';
  if (s === 'failed') return 'Failed';
  return formatOrderStatus(status);
}

export function orderStatusColor(status: string): string {
  const s = status.toLowerCase();
  if (s === 'completed') return '#86efac';
  if (s === 'processing' || s === 'confirmed') return '#93c5fd';
  if (s === 'cancelled') return '#fca5a5';
  if (s === 'awaiting payment') return '#fbbf24';
  return '#fbbf24';
}

function norm(status: string): string {
  return status.trim().toLowerCase().replace(/_/g, ' ');
}

/** Customer-facing progress steps for an order. */
export function buildTrackingSteps(order: CustomerOrder): TrackStep[] {
  const status = norm(order.status);
  const paymentStatus = norm(order.paymentStatus ?? '');

  if (status === 'cancelled') {
    return [
      {
        id: 'cancelled',
        label: 'Order cancelled',
        description: 'This order was cancelled. Contact JMB Prints if you have questions.',
        state: 'cancelled',
      },
    ];
  }

  const paymentDone =
    paymentStatus === 'paid' ||
    paymentStatus === '' ||
    paymentStatus === 'unpaid' ||
    status !== 'awaiting payment';

  const processingDone = status === 'processing' || status === 'completed';
  const completedDone = status === 'completed';

  const steps: Omit<TrackStep, 'state'>[] = [
    {
      id: 'placed',
      label: 'Order placed',
      description: order.createdAt
        ? `Received ${new Date(order.createdAt).toLocaleString()}`
        : 'Your order was received by JMB Prints.',
    },
    {
      id: 'payment',
      label: 'Payment',
      description:
        paymentStatus === 'paid'
          ? 'Payment confirmed.'
          : status === 'awaiting payment'
            ? 'Complete payment to continue processing.'
            : 'Pay on pickup / COD — payment at store.',
    },
    {
      id: 'processing',
      label: 'In progress',
      description: processingDone
        ? 'Your order is being prepared.'
        : 'Waiting for shop to start preparing your order.',
    },
    {
      id: 'completed',
      label: 'Ready / completed',
      description: completedDone
        ? 'Your order is complete. Thank you!'
        : 'You will be notified when your order is ready.',
    },
  ];

  let currentAssigned = false;
  return steps.map((step, index) => {
    let state: TrackStepState = 'upcoming';

    if (step.id === 'placed') {
      state = 'done';
    } else if (step.id === 'payment') {
      if (status === 'awaiting payment' && !paymentDone) {
        state = 'current';
        currentAssigned = true;
      } else if (paymentDone) {
        state = 'done';
      }
    } else if (step.id === 'processing') {
      if (!currentAssigned && status === 'processing') {
        state = 'current';
        currentAssigned = true;
      } else if (processingDone) {
        state = 'done';
      } else if (!currentAssigned && paymentDone && status === 'pending') {
        state = 'current';
        currentAssigned = true;
      }
    } else if (step.id === 'completed') {
      if (completedDone) {
        state = 'done';
      } else if (!currentAssigned && processingDone) {
        state = 'current';
        currentAssigned = true;
      }
    }

    if (!currentAssigned && index === steps.length - 1 && state === 'upcoming' && paymentDone) {
      state = 'current';
    }

    return { ...step, state };
  });
}
