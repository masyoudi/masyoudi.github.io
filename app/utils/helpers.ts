import { Fragment, type Component, type VNode } from 'vue-demi';
import { formatDate as _formatDate } from '@vueuse/core';
import type { UseDateFormatOptions } from '@vueuse/core';

/**
 * Find childrend nodes
 * @param vnodes - Vue Nodes
 * @param names - Node names
 * @returns vnode
 */
export function findNodeChildrens(vnodes: VNode[], ...names: string[]) {
  const scan = [...vnodes];
  const result = [] as VNode[];

  while (scan.length > 0) {
    const vnode = scan.shift() as VNode;

    if (vnode?.type === Fragment && Array.isArray(vnode.children)) {
      scan.push(...(vnode.children as VNode[]));
    }
    else if (names[0] === '*' || (vnode?.type && names.includes((vnode.type as Component).name ?? ''))) {
      result.push(vnode as VNode);
    }
  }

  return result;
}

/**
 * Date formatter. See available format https://vueuse.org/shared/useDateFormat/#usedateformat
 * @param date - Date to format
 * @param formatTemplate - Template format
 * @param options - Date format options
 * @returns string
 */
export function formatDate(date: string | number | Date, formatTemplate: string, options: UseDateFormatOptions = { locales: 'id-ID' }) {
  const _date = new Date(date);
  if (Number.isNaN(_date.valueOf())) {
    return '';
  }

  return _formatDate(_date, formatTemplate, options);
}
