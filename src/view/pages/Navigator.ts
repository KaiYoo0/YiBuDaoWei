/**
 * 页面导航（说明书 7.1 · U4）
 * 淡入 + 轻微右移；同页 force remount 无重复入栈。
 */
import { THEME } from '../themeSystem';
import type { Page, PageId } from './types';

const FADE_MS = THEME.motion.pageFadeMs;
const FADE_EASE = THEME.motion.easeOut;
const SLIDE_PX = 12;

export class Navigator {
  #root: HTMLElement;
  #pages = new Map<PageId, Page>();
  #current: PageId | null = null;
  #busy = false;

  constructor(root: HTMLElement) {
    this.#root = root;
  }

  register(page: Page): void {
    this.#pages.set(page.id, page);
  }

  /**
   * @param force 同页再次进入时强制 remount（对局退出重进清路径）
   */
  go(id: PageId, options?: { force?: boolean }): void {
    if (this.#busy) return;
    if (this.#current === id && !options?.force) {
      return;
    }

    const next = this.#pages.get(id);
    if (!next) {
      throw new Error(`[view/Navigator] 未注册页面: ${id}`);
    }

    this.#busy = true;
    const prevId = this.#current;
    const prevPage = prevId ? this.#pages.get(prevId) : undefined;

    const finish = () => {
      if (prevPage) {
        prevPage.unmount();
      }
      this.#root.replaceChildren();

      const shell = document.createElement('div');
      shell.style.cssText = [
        'height:100%',
        'width:100%',
        'opacity:0',
        `transform:translateX(${SLIDE_PX}px)`,
        `transition:opacity ${FADE_MS}ms ${FADE_EASE}, transform ${FADE_MS}ms ${FADE_EASE}`,
      ].join(';');
      this.#root.appendChild(shell);
      next.mount(shell);
      this.#current = id;

      requestAnimationFrame(() => {
        shell.style.opacity = '1';
        shell.style.transform = 'translateX(0)';
        window.setTimeout(() => {
          this.#busy = false;
        }, FADE_MS);
      });
    };

    if (prevId) {
      const currentShell = this.#root.firstElementChild as HTMLElement | null;
      if (currentShell) {
        currentShell.style.transition = `opacity ${FADE_MS}ms ${FADE_EASE}, transform ${FADE_MS}ms ${FADE_EASE}`;
        currentShell.style.opacity = '0';
        currentShell.style.transform = `translateX(${-SLIDE_PX / 2}px)`;
        window.setTimeout(finish, FADE_MS);
        return;
      }
    }
    finish();
  }

  get current(): PageId | null {
    return this.#current;
  }
}
