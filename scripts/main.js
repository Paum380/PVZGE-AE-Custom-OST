// main.js
// @ts-check

const TRACK_MAP = {
  CYS_LP_Egypt: ["assets/audio/CYS.mp3", 26.9],
  Stage1_LP_Egypt: ["assets/audio/P1.mp3", 140],
  Stage2_LP_Egypt: ["assets/audio/P2.mp3", 118.667],
  Stage3_LP_Egypt: ["assets/audio/P3.mp3", 118.667],
  Stage4_LP_Egypt: ["assets/audio/P4.mp3", 118.655]
}

const customClips = new Map();

export default {
  
  /** @param {import('../gp-next').StartupContext} ctx */
  startup(ctx) {
    const files = ctx.files.own();
    const cc = ctx.engine.getCc();

    ctx.registrations.add("custom-clips", {
      async prepare() {
        for (const [key, [path, length]] of Object.entries(TRACK_MAP)) {
          const bytes = await files.readBytes(path);
          if (!bytes) {
            ctx.log.warn(`[CUSTOM OST] Missing audio file: ${path}`);
            continue;
          }
          const blob = new Blob([bytes], { type: "audio/ogg" });
          const url = URL.createObjectURL(blob);

          await new Promise((resolve) => {
            cc.assetManager.loadRemote(url, { ext: ".ogg" }, (err, clip) => {
              if (!err && clip) {
                customClips.set(key, [clip, length]);
                //ctx.log.warn(`[CUSTOM OST] sucess with ${url}`);
              } else {
                ctx.log.warn(`[CUSTOM OST] Failed to decode ${path}`, err);
              }
              resolve();
            });
          });
        }
      },
      publish() {
        ctx.log.info(`[CUSTOM OST] Loaded ${customClips.size} custom tracks.`);
      },
      dispose() {
        customClips.clear();
      }
    });
  },

  /** @param {import('../gp-next').ModContext} ctx */
  setup(ctx) {
    const engine = ctx.unsafe?.engine;
    const Manager = engine.getModuleExport(
      "chunks:///_virtual/SoundManager.ts",
      "SoundManager"
    );

    const component = Manager.component;
    //For debug only
    window.component = component;

    for (const [key, [clip, length]] of customClips) {
      if(!Object.hasOwn(component.BackgroundMusic, key))
      {
        console.log(`[CUSTOM OST]: Audio Error, Key> ${key} does not exist`)
        continue;
      }
      component.BackgroundMusic[key].Duration = length;
      const name = component.BackgroundMusic[key].AudioName;
      delete window.audioEngine.manifest[name];
      
      window.audioEngine.registerExternalClip(name, clip._nativeUrl);
    }
  }
};