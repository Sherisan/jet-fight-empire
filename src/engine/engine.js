// Picks the round engine.
// - Opened from the lobby (?token=…): the live engine, real balance from the GameEngineAPI.
// - Opened directly (no session): demo mode, a practice balance in this browser.
// - ?demo forces demo mode; local dev without a token uses the API's dev token.
import { createEngine as createLive, multAt, timeFor } from './liveEngine';
import { createEngine as createDemo } from './demoEngine';

export { multAt, timeFor };

function hasSession() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('token')) return true;
  try { return !!sessionStorage.getItem('gameengine_token_jet-fight-empire'); } catch { return false; }
}

const forceDemo = new URLSearchParams(window.location.search).has('demo');
export const DEMO = forceDemo || (!hasSession() && !import.meta.env.DEV);

export const engines = {
  jet: DEMO ? createDemo('jet', 'Jet Fight Empire') : createLive('jet', 'Jet Fight Empire'),
};
