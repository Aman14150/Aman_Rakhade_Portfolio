// Joins parts that never move on their own, so the graphics chip gets a few big jobs instead of hundreds of small ones.
import { BufferAttribute, type BufferGeometry, InstancedMesh, type Material, Matrix4, Mesh, type Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** `moving` lists everything inside `root` that is moved, turned, scaled or hidden later. Those parts stay as they are. */
export function joinParts(root: Object3D, moving: ReadonlySet<Object3D>) {
  root.updateMatrixWorld(true);
  const homes = [root, ...[...moving].filter((item) => !(item instanceof Mesh))];
  for (const home of homes) {
    const piles = new Map<string, Array<Mesh<BufferGeometry, Material>>>();
    const look = (item: Object3D) => {
      for (const child of item.children) {
        if (moving.has(child)) continue;
        if (child instanceof Mesh && !(child instanceof InstancedMesh) && !Array.isArray(child.material) && child.visible) {
          const key = `${child.material.uuid}|${child.renderOrder}`;
          piles.set(key, [...(piles.get(key) ?? []), child]);
        }
        look(child);
      }
    };
    look(home);
    const back = new Matrix4().copy(home.matrixWorld).invert();
    for (const pile of piles.values()) {
      if (pile.length < 2 || pile.some((mesh) => mesh.children.length)) continue;
      const shared = Object.keys(pile[0].geometry.attributes).filter((name) => pile.every((mesh) => mesh.geometry.hasAttribute(name)));
      const shapes = pile.map((mesh) => {
        const shape = mesh.geometry.clone();
        for (const name of Object.keys(shape.attributes)) if (!shared.includes(name)) shape.deleteAttribute(name);
        shape.morphAttributes = {};
        if (!shape.index) shape.setIndex(new BufferAttribute(Uint32Array.from({ length: shape.getAttribute("position").count }, (_, index) => index), 1));
        return shape.applyMatrix4(new Matrix4().multiplyMatrices(back, mesh.matrixWorld));
      });
      const whole = mergeGeometries(shapes);
      for (const shape of shapes) shape.dispose();
      const joined = new Mesh(whole, pile[0].material);
      joined.renderOrder = pile[0].renderOrder;
      for (const mesh of pile) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      home.add(joined);
    }
  }
}
