// Player traversal: walk / fly, ground clamp, building collision.
// Reads Input actions only (input.js); position is ground-plane
// metres {x east, y north, h height}, yaw 0 = facing north.

export class Player {
  constructor(spawn, heightAt, colliders, waterLevel) {
    this.x = spawn.x; this.y = spawn.y;
    this.yaw = spawn.yaw || 0; this.pitch = 0.20; // roofs/sky in first frame
    this.heightAt = heightAt;
    this.colliders = colliders;
    this.waterLevel = waterLevel;
    this.h = heightAt(this.x, this.y);
    this.vy = 0;
    this.mode = 'walk';            // 'walk' | 'fly'
    this.grounded = true;
    this.heading = this.yaw;       // body facing (lags camera in 3rd person)
    this.speedNow = 0;
  }
  ground() {
    // Wade, don't sink: the riverbed is below the surface you walk on.
    return Math.max(this.heightAt(this.x, this.y), this.waterLevel - 1.1);
  }
  toggleFly() {
    this.mode = this.mode === 'walk' ? 'fly' : 'walk';
    this.vy = 0;
    if (this.mode === 'fly') this.h = Math.max(this.h, this.ground() + 1.2);
  }
  // input: polled Input; dt seconds (fixed step from the World tick)
  update(input, dt) {
    if (input.consume('fly')) this.toggleFly();
    const look = input.takeLook();
    this.yaw += look.x; // look right = turn right (yaw 0 north, + east)
    this.pitch = Math.max(-0.15, Math.min(1.25, this.pitch + look.y));

    const { x: strafe, y: forward } = input.move;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // forward = (sin, cos) in (east, north) at yaw 0 facing north;
    // right = (cos, -sin)
    let dx = sin * forward + cos * strafe;
    let dy = cos * forward - sin * strafe;
    const len = Math.hypot(dx, dy);
    if (len > 0) { dx /= len; dy /= len; }

    const ground = this.ground();
    const wading = this.heightAt(this.x, this.y) < this.waterLevel - 0.2
      && this.mode === 'walk';
    let speed = this.mode === 'fly'
      ? (input.sprint ? 46 : 17)
      : (input.sprint ? 11 : 5.6);
    if (wading) speed *= 0.45;
    this.speedNow = len > 0.05 ? speed * Math.min(1, len) : 0;

    let nx = this.x + dx * speed * dt;
    let ny = this.y + dy * speed * dt;
    // Steep ground slows the climb; it never walls the player out.
    if (this.mode === 'walk' && len > 0) {
      const climb = this.heightAt(nx, ny) - this.heightAt(this.x, this.y);
      if (climb > 0) {
        const f = Math.max(0.3, 1 - climb / (speed * dt + 1e-6) * 0.55);
        nx = this.x + (nx - this.x) * f;
        ny = this.y + (ny - this.y) * f;
      }
    }
    const [cx, cy] = this.colliders.resolve(nx, ny, 0.45, this.h);
    this.x = cx; this.y = cy;
    if (len > 0.05) {
      const want = Math.atan2(dx, dy);
      let d = want - this.heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.heading += d * Math.min(1, dt * 10);
    }

    if (this.mode === 'fly') {
      const climb = (input.rise ? 1 : 0) - (input.sink ? 1 : 0);
      this.h += climb * (input.sprint ? 26 : 11) * dt;
      this.h = Math.max(this.ground() + 0.4, Math.min(this.h, ground + 900));
      this.grounded = false;
    } else {
      if (input.jump && this.grounded) { this.vy = 4.8; this.grounded = false; }
      this.vy -= 15 * dt;
      this.h += this.vy * dt;
      const g = this.ground();
      if (this.h <= g) { this.h = g; this.vy = 0; this.grounded = true; }
      else if (this.h - g < 0.55 && this.vy <= 0) {
        this.h = g; this.vy = 0; this.grounded = true; // step down slopes
      } else this.grounded = false;
    }
  }
}
