import type { PlayerControlInput } from '../core/GameEngine';

export interface InputCallbacks {
  onTogglePause?: () => void;
  onToggleMute?: () => void;
}

export class InputController {
  private readonly keys = new Set<string>();
  private readonly virtualDirs = {
    left: false,
    right: false,
    up: false,
    down: false
  };

  private dropQueued = false;
  private dashQueued = false;
  private shieldQueued = false;
  private elfQueued = false;
  private rightSkillQueued = false;

  private dragPointerId: number | null = null;
  private pointerTargetX: number | null = null;
  private pointerTargetY: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;

  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: InputCallbacks;

  constructor(canvas: HTMLCanvasElement, callbacks: InputCallbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.bindKeyboard();
    this.bindCanvasPointer();
  }

  public requestDrop(): void {
    this.dropQueued = true;
  }

  public requestDash(): void {
    this.dashQueued = true;
  }

  public requestShield(): void {
    this.shieldQueued = true;
  }

  public requestElf(): void {
    this.elfQueued = true;
  }

  public requestRightSkill(): void {
    this.rightSkillQueued = true;
  }

  public setVirtualDirection(
    dir: 'left' | 'right' | 'up' | 'down',
    pressed: boolean
  ): void {
    this.virtualDirs[dir] = pressed;
  }

  public resetState(): void {
    this.keys.clear();
    this.virtualDirs.left = false;
    this.virtualDirs.right = false;
    this.virtualDirs.up = false;
    this.virtualDirs.down = false;
    this.dropQueued = false;
    this.dashQueued = false;
    this.shieldQueued = false;
    this.elfQueued = false;
    this.rightSkillQueued = false;
    this.dragPointerId = null;
    this.pointerTargetX = null;
    this.pointerTargetY = null;
  }

  public poll(): PlayerControlInput {
    let moveX = 0;
    let moveY = 0;

    if (
      this.keys.has('ArrowLeft') ||
      this.keys.has('KeyA') ||
      this.virtualDirs.left
    ) {
      moveX -= 1;
    }
    if (
      this.keys.has('ArrowRight') ||
      this.keys.has('KeyD') ||
      this.virtualDirs.right
    ) {
      moveX += 1;
    }
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.virtualDirs.up) {
      moveY -= 1;
    }
    if (
      this.keys.has('ArrowDown') ||
      this.keys.has('KeyS') ||
      this.virtualDirs.down
    ) {
      moveY += 1;
    }

    const input: PlayerControlInput = {
      moveX,
      moveY,
      dropRequested: this.dropQueued || this.keys.has('Space'),
      dashRequested: this.dashQueued,
      shieldRequested: this.shieldQueued,
      elfRequested: this.elfQueued,
      rightSkillRequested: this.rightSkillQueued,
      pointerTargetX: this.pointerTargetX,
      pointerTargetY: this.pointerTargetY
    };

    this.dropQueued = false;
    this.dashQueued = false;
    this.shieldQueued = false;
    this.elfQueued = false;
    this.rightSkillQueued = false;

    return input;
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (
        e.code === 'Space' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }

      if (e.code === 'Space' && !e.repeat) {
        this.dropQueued = true;
      } else if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
        this.dashQueued = true;
      } else if (e.code === 'KeyQ' && !e.repeat) {
        this.shieldQueued = true;
      } else if (e.code === 'KeyE' && !e.repeat) {
        this.elfQueued = true;
      } else if ((e.code === 'KeyR' || e.code === 'KeyF') && !e.repeat) {
        this.rightSkillQueued = true;
      } else if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
        this.callbacks.onTogglePause?.();
      } else if (e.code === 'KeyM' && !e.repeat) {
        this.callbacks.onToggleMute?.();
      }

      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.resetState();
    });
  }

  private bindCanvasPointer(): void {
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        if (e.button === 2) {
          this.rightSkillQueued = true;
          return;
        }
        if (e.button === 0) {
          this.dropQueued = true;
        }
        return;
      }

      const pos = this.toCanvasCoords(e);
      if (pos.y > this.canvas.clientHeight * 0.48) {
        this.dropQueued = true;
      } else if (this.dragPointerId === null) {
        this.dragPointerId = e.pointerId;
        this.dragStartX = pos.x;
        this.dragStartY = pos.y;
        this.dragMoved = false;
        this.pointerTargetX = pos.x;
        this.pointerTargetY = pos.y;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.dragPointerId) return;
      const pos = this.toCanvasCoords(e);
      if (Math.hypot(pos.x - this.dragStartX, pos.y - this.dragStartY) > 12) {
        this.dragMoved = true;
      }
      this.pointerTargetX = pos.x;
      this.pointerTargetY = pos.y;
    });

    const releasePointer = (e: PointerEvent) => {
      if (e.pointerId !== this.dragPointerId) return;
      if (!this.dragMoved) {
        this.dropQueued = true;
      }
      this.dragPointerId = null;
      this.pointerTargetX = null;
      this.pointerTargetY = null;
    };

    window.addEventListener('pointerup', releasePointer);
    window.addEventListener('pointercancel', releasePointer);
  }

  private toCanvasCoords(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }
}
