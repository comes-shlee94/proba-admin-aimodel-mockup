import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { restoreFocus } from '../../lib/input-modality';

interface MenuItem {
  key: string;
  label: string;
  onSelect: () => void;
}

interface ManageMenuProps {
  /** Used for the accessible names: "<label> 관리". */
  label: string;
  items: MenuItem[];
  /** Exposed as data-model-manage so the page can return focus here after a dialog or drawer closes. */
  triggerId: string;
}

interface Placement {
  top: number;
  right: number;
  side: 'bottom' | 'top';
}

const GAP = 4;
const COLLISION_PADDING = 5; // Base UI default

/**
 * 관리 column: the same gear image and dropdown as 조직 관리 / 사용자 관리
 * (rounded-lg bg-popover p-1 shadow-md ring-1 ring-edge min-w-28). Like Base UI's menu it opens
 * bottom-end and flips above the gear when there is no room below.
 */
export function ManageMenu({ label, items, triggerId }: ManageMenuProps) {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const openedWithKeyboard = useRef(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) restoreFocus(buttonRef.current);
  };

  /** Below the gear (right edges aligned); above it when it does not fit below; always on screen. */
  const computePlacement = (): Placement | null => {
    const button = buttonRef.current;
    if (!button) return null;
    const rect = button.getBoundingClientRect();
    const right = window.innerWidth - rect.right;
    const height = menuRef.current?.offsetHeight ?? 0; // offsetHeight ignores the pop-in scale
    if (!height) return { top: rect.bottom + GAP, right, side: 'bottom' }; // not measured yet
    const fitsBelow = rect.bottom + GAP + height <= window.innerHeight - COLLISION_PADDING;
    const fitsAbove = rect.top - GAP - height >= COLLISION_PADDING;
    const side = !fitsBelow && fitsAbove ? 'top' : 'bottom';
    const wanted = side === 'top' ? rect.top - GAP - height : rect.bottom + GAP;
    const top = Math.max(COLLISION_PADDING, Math.min(wanted, window.innerHeight - COLLISION_PADDING - height));
    return { top, right, side };
  };

  // First pass when opening (menu not measured yet), second pass once it has a height.
  useLayoutEffect(() => {
    setPlacement(open ? computePlacement() : null);
  }, [open]);

  const rendered = open && placement !== null;

  useLayoutEffect(() => {
    if (rendered) setPlacement(computePlacement());
  }, [rendered]);

  useEffect(() => {
    if (!rendered) return;
    // Keyboard opening highlights the first item; pointer opening highlights nothing (Base UI behaviour).
    if (openedWithKeyboard.current) menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    else menuRef.current?.focus();
    // Like Base UI's anchored positioning: follow the gear on scroll/resize instead of closing.
    const reposition = () => setPlacement(computePlacement());
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [rendered]);

  const toggle = (event: MouseEvent) => {
    event.stopPropagation(); // the gear sits inside a clickable row
    openedWithKeyboard.current = event.detail === 0; // Enter/Space produce a click with detail 0
    setOpen((value) => !value);
  };

  const select = (item: MenuItem) => {
    close(true);
    item.onSelect();
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const menuItems = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const index = menuItems.indexOf(document.activeElement as HTMLElement);
    const focusAt = (i: number) => menuItems[(i + menuItems.length) % menuItems.length]?.focus();
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        focusAt(index + 1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        focusAt(index === -1 ? menuItems.length - 1 : index - 1);
        break;
      case 'Home':
        event.preventDefault();
        focusAt(0);
        break;
      case 'End':
        event.preventDefault();
        focusAt(menuItems.length - 1);
        break;
      case 'Escape':
        event.preventDefault();
        close(true);
        break;
      case 'Tab':
        // Put focus back on the gear and let the browser's Tab move on from there.
        close(true);
        break;
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        data-model-manage={triggerId}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${label} 관리`}
        onClick={toggle}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
        }}
        className="cursor-pointer rounded-sm align-middle outline-hidden focus-visible:ring-2 focus-visible:ring-admin/40"
      >
        <img alt="" className="mx-auto size-5 object-contain" src="/images/icon/admin/setting.png" />
      </button>
      {rendered &&
        createPortal(
          // React events bubble through portals along the React tree: without this the row's onClick
          // would also fire (opening the detail drawer) for every click inside the menu.
          <div onClick={(event) => event.stopPropagation()}>
            {/* Like Base UI's modal menu: an outside click only closes the menu and never reaches the row. */}
            <div
              aria-hidden
              className="fixed inset-0 z-40"
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                if (event.detail > 1) return; // second click of a double-click
                close(true);
              }}
            />
            <div
              ref={menuRef}
              id={menuId}
              role="menu"
              tabIndex={-1}
              aria-label={`${label} 관리`}
              aria-orientation="vertical"
              data-side={placement.side}
              onKeyDown={onMenuKeyDown}
              style={{ top: placement.top, right: placement.right }}
              className={`fixed z-50 min-w-28 animate-pop-in rounded-lg bg-white p-1 text-ink shadow-md ring-1 ring-edge outline-hidden ${
                placement.side === 'top' ? 'origin-bottom-right' : 'origin-top-right'
              }`}
            >
              {items.map((item) => (
                <div
                  key={item.key}
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => select(item)}
                  onMouseEnter={(event) => event.currentTarget.focus()} // highlight follows the pointer
                  onMouseLeave={() => menuRef.current?.focus()}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      select(item);
                    }
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm whitespace-nowrap text-ink outline-hidden select-none focus:bg-canvas"
                >
                  {item.label}
                </div>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
