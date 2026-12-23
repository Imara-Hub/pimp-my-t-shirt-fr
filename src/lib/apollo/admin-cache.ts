import { InMemoryCache } from '@apollo/client';
import { relayStylePagination } from '@apollo/client/utilities';

/**
 * The dashboard cache. Lists are cursor pages (`first`, `after`): "load more" adds the next page to
 * the list kept for the same filters (the key arguments).
 */
export function makeAdminCache(): InMemoryCache {
  return new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          catalogueProducts: relayStylePagination(['status', 'categoryId', 'search']),
          stockMovements: relayStylePagination(['variantId', 'productId']),
          lowStock: relayStylePagination(),
          orders: relayStylePagination(['filter']),
          customers: relayStylePagination(['search']),
          paymentIssues: relayStylePagination(),
          refundDueOrders: relayStylePagination(),
          staffMembers: relayStylePagination(['role', 'status']),
          auditLog: relayStylePagination([
            'action',
            'entityType',
            'entityId',
            'actorId',
            'from',
            'to',
          ]),
          notificationOutbox: relayStylePagination(['status']),
          liveSessions: relayStylePagination(['status']),
          discountCodes: relayStylePagination(['active']),
        },
      },
      // One shop, one settings record: saving it updates every screen that shows it.
      ShopSettings: { keyFields: [] },
      // Embedded values without an id: replace, never merge field by field.
      LocalizedText: { merge: false },
    },
  });
}
