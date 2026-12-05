export function externalProject(engine: string, targetPath?: string): boolean;
export function projectRoot(engine: string, targetPath?: string): string | null;
export function hasSymlinkEscape(root: string, target: string): boolean;
export function rejectSharedAudio(engine: string, file: string): void;
export function projectPublicMedia(engine: string, src: string, explicitProject?: string): string | null;
export function projectGeneratedAudioPath(engine: string, slug: string, file: string, targetPath?: string): string | null;
export function viteFsPath(path: string): string;
export const PROJECT_MEDIA_TYPES: Readonly<Record<string, string>>;
