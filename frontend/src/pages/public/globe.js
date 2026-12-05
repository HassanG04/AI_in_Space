// Intersect a perspective camera ray with a unit sphere. The map is
// equirectangular; lighting, view angle and rotation are illustrative.
const vertex = `
attribute vec2 position;
varying vec2 screen;
void main() {
  screen = position;
  gl_Position = vec4(position, 0., 1.);
}`;

const fragment = `
precision highp float;
varying vec2 screen;
uniform sampler2D surface;
uniform float solar, angle, distanceToEye, pixel;
uniform vec2 view;
mat2 turn(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
void main() {
  vec3 eye = vec3(0., 0., distanceToEye);
  vec3 ray = normalize(vec3(screen * .29, -1.));
  float near = -dot(eye, ray);
  float hit = near * near - dot(eye, eye) + 1.;
  if (hit < 0.) discard;
  vec3 normal = normalize(eye + (near - sqrt(hit)) * ray);
  float facing = max(dot(normal, -ray), 0.);
  normal.yz = turn(view.y) * normal.yz;
  normal.xz = turn(view.x) * normal.xz;
  float light = dot(normal, normalize(vec3(-.83, .45, .46)));
  normal.xy = turn(.26) * normal.xy;
  vec2 uv = vec2(.5 + atan(normal.x, normal.z)/6.283185 + angle,
                 .5 - asin(clamp(normal.y,-1.,1.))/3.141593);
  vec3 color = texture2D(surface, uv).rgb;
  if (solar > .5) {
    color *= vec3(1.15,1.03,.97) * (.72 + .39 * sqrt(facing));
  } else {
    color *= .045 + 1.18 * sqrt(max(light,0.)) * smoothstep(-.04,.26,light);
    color += vec3(.012,.023,.045) + vec3(.32,.52,.75) *
             pow(1.-facing,3.) * (.15 + max(light,0.));
  }
  float alpha = smoothstep(0., pixel, hit);
  gl_FragColor = vec4(color * alpha, alpha);
}`;

export function renderGlobe(canvas, body, motion, ready) {
  if (typeof IntersectionObserver !== 'function' || typeof ResizeObserver !== 'function') return;
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = name => gl.getUniformLocation(program, name);
  const angle = uniform('angle'), view = uniform('view'), distance = uniform('distanceToEye');
  gl.uniform1f(uniform('solar'), Number(body === 'sun'));
  const texture = gl.createTexture();
  const image = new Image();
  let frame, previous = 0, elapsed = 0, yaw = 0, pitch = 0;
  let loaded = false, visible = false, painted = false, size = 0;

  function draw(now) {
    frame = null;
    if (now - previous < 32) { schedule(); return; }
    const seconds = Math.min(.05, (now - previous) / 1000);
    previous = now;
    // Resizing clears the buffer. Do it in the same frame as the redraw.
    if (!painted || canvas.width !== size) {
      canvas.width = canvas.height = size;
      gl.viewport(0, 0, size, size);
      gl.uniform1f(uniform('pixel'), 4 / size);
    }
    if (!motion.paused) elapsed += seconds;
    yaw += (motion.yaw - yaw) * .14;
    pitch += (motion.pitch - pitch) * .14;
    const approach = motion.paused ? 0 : Math.exp(-elapsed * 3);
    gl.uniform1f(distance, 3.75 + .8 * approach);
    gl.uniform2f(view, yaw + .35 * approach, pitch - .05);
    gl.uniform1f(angle, .18 - elapsed / (body === 'sun' ? 150 : 90));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!painted) {
      painted = true;
      ready(true);
    }
    if (!motion.paused) schedule();
  }
  function schedule() {
    if (!frame && loaded && size && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  motion.refresh = schedule;
  const resize = new ResizeObserver(([entry]) => {
    size = Math.min(1024, Math.max(1, Math.round(entry.contentRect.width * devicePixelRatio)));
    schedule();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  function lost() {
    loaded = false;
    cancelAnimationFrame(frame);
    ready(false);
  }
  image.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) return;
    loaded = true;
    schedule();
  };
  image.src = import.meta.env.BASE_URL + 'imagery/2k_' + body + '.jpg';
  resize.observe(canvas);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', schedule);
  return () => {
    image.onload = null;
    cancelAnimationFrame(frame);
    resize.disconnect();
    observer.disconnect();
    document.removeEventListener('visibilitychange', schedule);
    canvas.removeEventListener('webglcontextlost', lost);
    gl.deleteBuffer(buffer);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
    motion.refresh = null;
  };
}
