import { ASSET_MANIFEST, type SpriteName } from '../config/constants';

export class AssetLoader {
  private readonly sprites = new Map<SpriteName, HTMLImageElement>();

  public async loadAll(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    const entries = Object.entries(ASSET_MANIFEST.sprites) as [SpriteName, string][];
    const total = entries.length;
    let loaded = 0;

    await Promise.all(
      entries.map(
        ([key, url]) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
              this.sprites.set(key, img);
              loaded += 1;
              onProgress?.(loaded, total);
              resolve();
            };
            img.onerror = () => {
              console.warn(`[AssetLoader] 贴图加载失败，将使用矢量回退绘制: ${url}`);
              loaded += 1;
              onProgress?.(loaded, total);
              resolve();
            };
            img.src = url;
          })
      )
    );
  }

  public getSprite(name: SpriteName): HTMLImageElement | undefined {
    return this.sprites.get(name);
  }
}
