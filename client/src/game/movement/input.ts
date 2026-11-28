import { clamp, emptyInput, type InputCommand } from '@helmet-wars/shared';

export type Action = 'forward' | 'back' | 'left' | 'right' | 'jump' | 'aim' | 'slide' | 'interact' | 'fire' | 'reload' | 'weapon1' | 'weapon2' | 'weapon3' | 'grenade' | 'emote' | 'melee' | 'ability';

/** Key codes per action. C doubles for slide because browsers reserve Ctrl+W. */
export const DEFAULT_BINDINGS: Record<Action, string[]> = {
  forward: ['KeyW'],
  back: ['KeyS'],
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['Space'],
  // Right click aims too. Running is automatic when moving forward without aiming.
  aim: ['ShiftLeft', 'ShiftRight'],
  slide: ['ControlLeft', 'ControlRight', 'KeyC'],
  interact: ['KeyE'],
  // F stands in for the left button when the mouse is not captured.
  fire: ['KeyF', 'Mouse0'],
  reload: ['KeyR'],
  weapon1: ['Digit1'],
  weapon2: ['Digit2'],
  weapon3: ['Digit3'],
  grenade: ['KeyQ'],
  emote: ['KeyB'],
  melee: ['KeyV'],
  ability: ['KeyX'],
};

const MAX_PITCH = Math.PI / 2 - 0.02;

/** Collects keyboard and mouse state and turns it into one InputCommand per simulation tick. */
export class PlayerInput {
  yaw = 0;
  pitch = 0;
  private rightHeld = false;
  /** Mouse turn speed while zoomed, relative to normal. */
  aimScale = 0.65;
  private scroll = 0;
  /** True while Shift or the right mouse button is held. */
  get aiming(): boolean {
    return this.enabled && (this.rightHeld || this.bindings.aim.some((code) => this.held.has(code)));
  }

  /** Gameplay keys are ignored while a menu is open. */
  enabled = false;
  private readonly held = new Set<string>();
  /** Keys pressed since the last tick, so a tap shorter than one tick still registers. */
  private readonly tapped = new Set<string>();
  private readonly abort = new AbortController();

  constructor(
    private readonly target: HTMLElement,
    private readonly sensitivity: () => number,
    private readonly bindings: Record<Action, string[]> = DEFAULT_BINDINGS,
  ) {
    const { signal } = this.abort;
    const bound = new Set(Object.values(bindings).flat());
    window.addEventListener(
      'keydown',
      (e) => {
        if (!this.enabled || !bound.has(e.code)) return;
        e.preventDefault();
        this.held.add(e.code);
        if (!e.repeat) this.tapped.add(e.code);
      },
      { signal },
    );
    window.addEventListener('keyup', (e) => this.held.delete(e.code), { signal });
    window.addEventListener('blur', () => this.reset(), { signal });
    window.addEventListener(
      'mousemove',
      (e) => {
        if (!this.enabled) return;
        // Without pointer lock (it can be refused), dragging with the left button still looks around.
        if (document.pointerLockElement !== this.target && !(e.buttons & 1)) return;
        const scale = (this.sensitivity() / 1000) * (this.aiming ? this.aimScale : 1);
        this.yaw -= e.movementX * scale;
        this.pitch = clamp(this.pitch - e.movementY * scale, -MAX_PITCH, MAX_PITCH);
      },
      { signal },
    );
    window.addEventListener(
      'mousedown',
      (e) => {
        this.rightHeld ||= this.enabled && e.button === 2;
        if (!this.enabled || e.button !== 0) return;
        if (document.pointerLockElement === this.target) {
          this.held.add('Mouse0');
          this.tapped.add('Mouse0');
        } else {
          // Without pointer lock a left drag looks around, so it must not fire; ask to capture the mouse instead.
          Promise.resolve(this.target.requestPointerLock()).catch(() => {});
        }
      },
      { signal },
    );
    window.addEventListener(
      'mouseup',
      (e) => {
        if (e.button === 2) this.rightHeld = false;
        if (e.button === 0) this.held.delete('Mouse0');
      },
      { signal },
    );
    window.addEventListener('wheel', (e) => this.enabled && e.deltaY && (this.scroll = Math.sign(e.deltaY)), { signal });
    target.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  }

  private isDown(action: Action): boolean {
    return this.bindings[action].some((code) => this.held.has(code) || this.tapped.has(code));
  }

  /** True if `action` was pressed since the last tick. Call before sample(). */
  pressed(action: Action): boolean {
    return this.bindings[action].some((code) => this.tapped.has(code));
  }

  sample(): InputCommand {
    const input: InputCommand = {
      ...emptyInput(this.yaw),
      pitch: this.pitch,
      moveX: Number(this.isDown('right')) - Number(this.isDown('left')),
      moveZ: Number(this.isDown('forward')) - Number(this.isDown('back')),
      jump: this.isDown('jump'),
      sprint: this.isDown('forward') && !this.aiming,
      crouch: this.isDown('slide'),
      ads: this.aiming,
      fire: this.isDown('fire'),
      reload: this.isDown('reload'),
      slot: ['weapon1', 'weapon2', 'weapon3'].findIndex((a) => this.pressed(a as Action)),
    };
    this.tapped.clear();
    return input;
  }

  /** One step up or down the weapon list from the mouse wheel, once. */
  takeScroll(): number {
    const step = this.scroll;
    this.scroll = 0;
    return step;
  }

  reset(): void {
    this.held.clear();
    this.tapped.clear();
    this.rightHeld = false;
  }

  dispose(): void {
    this.abort.abort();
  }
}
