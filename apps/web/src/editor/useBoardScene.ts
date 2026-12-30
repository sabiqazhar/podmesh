import { useEffect, useState } from 'react';
import type { Doc } from 'yjs';
import { materializeScene, type BoardScene } from './document';

export const EMPTY_SCENE: BoardScene = {
  model: {
    version: 1,
    direction: 'TD',
    nodes: [],
    edges: [],
    groups: [],
    classDefs: [],
  },
  nodes: [],
  groups: [],
};

interface SceneState {
  doc: Doc | null;
  scene: BoardScene;
}

export function useBoardScene(doc: Doc | null): BoardScene {
  const [state, setState] = useState<SceneState>(() => ({
    doc,
    scene: doc ? materializeScene(doc) : EMPTY_SCENE,
  }));

  useEffect(() => {
    if (!doc) {
      setState({ doc: null, scene: EMPTY_SCENE });
      return;
    }
    const update = () => setState({ doc, scene: materializeScene(doc) });
    update();
    doc.on('update', update);
    return () => {
      doc.off('update', update);
    };
  }, [doc]);

  if (state.doc !== doc) {
    return doc ? materializeScene(doc) : EMPTY_SCENE;
  }
  return state.scene;
}
