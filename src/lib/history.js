// Undo/redo as two snapshot stacks around the present state.
//
// The rule that makes this safe: every edit commits a deep clone, and
// undo/redo hand back clones too. The UI mutates working copies freely
// between commits, so a later edit can never rewrite a snapshot that is
// already sitting in the stack.

import { MAX_HISTORY, cloneState } from './grid.js';

export class History {
  constructor(initial, limit = MAX_HISTORY) {
    this.limit = Math.max(1, limit);
    this.past = [];
    this.present = cloneState(initial);
    this.future = [];
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  get undoCount() {
    return this.past.length;
  }

  get redoCount() {
    return this.future.length;
  }

  commit(next) {
    this.past.push(this.present);
    if (this.past.length > this.limit) this.past.shift();
    this.present = cloneState(next);
    this.future = [];
    return this.state;
  }

  undo() {
    if (!this.canUndo) return null;
    this.future.unshift(this.present);
    this.present = this.past.pop();
    return this.state;
  }

  redo() {
    if (!this.canRedo) return null;
    this.past.push(this.present);
    if (this.past.length > this.limit) this.past.shift();
    this.present = this.future.shift();
    return this.state;
  }

  // A copy, so callers can mutate it as the next draft without touching
  // the snapshot that is currently present.
  get state() {
    return cloneState(this.present);
  }
}
