import { flatMapDeep, isEqual } from 'lodash';

// order matters as it will determine transition direction in ./helpers#isRouteAfter()
const RAW_ROUTE_NAMES = {
  HOME: 'HOME',
  LOGIN: 'LOGIN',
  HISTORY: 'HISTORY',
  ATTENDANCE: 'ATTENDANCE',
  STATS: {
    INDEX: 'STATS.INDEX',
    USAGE: 'STATS.USAGE',
    INCOME: 'STATS.INCOME',
    ACTIVITY: 'STATS.ACTIVITY',
  },
  MEMBERS: {
    LIST: 'MEMBERS.LIST',
    DETAIL: {
      INDEX: 'MEMBERS.DETAIL.INDEX',
      TIMELINE: {
        INDEX: 'MEMBERS.DETAIL.TIMELINE.INDEX',
        ACTIVITY: {
          NEW: 'MEMBERS.DETAIL.TIMELINE.ACTIVITY.NEW',
          DETAIL: 'MEMBERS.DETAIL.TIMELINE.ACTIVITY.DETAIL',
        },
      },
      PROFILE: {
        INDEX: 'MEMBERS.DETAIL.PROFILE.INDEX',
      },
      NOMAD: {
        INDEX: 'MEMBERS.DETAIL.NOMAD.INDEX',
      },
      VISIT: {
        INDEX: 'MEMBERS.DETAIL.VISIT.INDEX',
      },
      ORDERS: {
        INDEX: 'MEMBERS.DETAIL.ORDERS.INDEX',
        TICKETS: {
          NEW: 'MEMBERS.DETAIL.ORDERS.TICKETS.NEW',
          DETAIL: 'MEMBERS.DETAIL.ORDERS.TICKETS.DETAIL',
        },
        SUBSCRIPTIONS: {
          NEW: 'MEMBERS.DETAIL.ORDERS.SUBSCRIPTIONS.NEW',
          DETAIL: 'MEMBERS.DETAIL.ORDERS.SUBSCRIPTIONS.DETAIL',
        },
        MEMBERSHIPS: {
          NEW: 'MEMBERS.DETAIL.ORDERS.MEMBERSHIPS.NEW',
          DETAIL: 'MEMBERS.DETAIL.ORDERS.MEMBERSHIPS.DETAIL',
        },
      },
    },
  },
  MESSAGES: {
    LIST: 'MESSAGES.LIST',
    DETAIL: 'MESSAGES.DETAIL',
    NEW: 'MESSAGES.NEW',
  },
  SETTINGS: 'SETTINGS',
  MISCELLANEOUS: 'MISCELLANEOUS',
  USER: {
    PROFILE: 'USER.PROFILE',
  },
};

export const ROUTE_NAME_SEPARATOR = '.';

/**
 * Recursively build names from an object keys
 * to be really safe when running through the route tree
 * as values should always match the key path in the object
 */
const buildRouteNamesFromObject = <Type>(parent: Object, prefix: string = ''): Type => {
  return Object.entries(parent).reduce((accumulator, [key, value]) => {
    const builtValue =
      typeof value === 'string'
        ? prefix.concat(key)
        : buildRouteNamesFromObject(value, prefix.concat(key).concat(ROUTE_NAME_SEPARATOR));
    if (typeof value === 'string' && !isEqual(value, builtValue)) {
      // force myself to write safer code
      console.warn(`Route name ${builtValue} mismatch: ${value}`);
    }
    return {
      ...accumulator,
      [key]: builtValue,
    };
  }, {} as Type);
};

export const ROUTE_NAMES = buildRouteNamesFromObject<typeof RAW_ROUTE_NAMES>(RAW_ROUTE_NAMES);

// https://stackoverflow.com/a/56889859/15183871
export const flattenDeepObject = (item: any): string[] => {
  if (typeof item === 'string') return [item];
  return [...flatMapDeep(Object.values(item), flattenDeepObject)];
};

export const ROUTE_QUERY_ARRAY_SEPARATOR = ',';
