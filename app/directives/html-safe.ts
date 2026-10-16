import type { Directive, DirectiveBinding } from 'vue';
import xss from 'xss';
import type { FilterXSS as FilterXSSType, IFilterXSSOptions, IWhiteList } from 'xss';

interface XssModule {
  (html: string, options?: IFilterXSSOptions): string;
  FilterXSS: typeof FilterXSSType;
  getDefaultWhiteList: () => IWhiteList;
  getDefaultCSSWhiteList: () => Record<string, boolean>;
}

const xssModule = xss as unknown as XssModule;

const whiteList = xssModule.getDefaultWhiteList();
for (const tag of Object.keys(whiteList)) {
  whiteList[tag] = [...(whiteList[tag] ?? []), 'class', 'style'];
}
whiteList.pre = [...(whiteList.pre ?? []), 'tabindex'];

const cssWhiteList = xssModule.getDefaultCSSWhiteList();
cssWhiteList['--shiki-dark'] = true;
cssWhiteList['--shiki-dark-bg'] = true;
cssWhiteList['--shiki-dark-font-style'] = true;
cssWhiteList['--shiki-dark-font-weight'] = true;
cssWhiteList['--shiki-dark-text-decoration'] = true;

const sanitizer = new xssModule.FilterXSS({
  whiteList,
  css: {
    whiteList: cssWhiteList
  }
});

export function sanitizeHtml(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  return sanitizer.process(String(value));
}

function updateHtmlSafe(el: HTMLElement, binding: DirectiveBinding<string | null | undefined>) {
  if (binding.value === binding.oldValue) {
    return;
  }
  el.innerHTML = sanitizeHtml(binding.value);
}

export const vHtmlSafe: Directive<HTMLElement, string | null | undefined> = {
  mounted(el, binding) {
    el.innerHTML = sanitizeHtml(binding.value);
  },
  updated: updateHtmlSafe,
  getSSRProps() {
    return {};
  }
};
