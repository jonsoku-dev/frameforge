export const BUNDLE_PATH: string;
export const NOTICES_PATH: string;

export interface BundledPackageNotice {
  name: string;
  version: string;
  license: string;
  copyright: string[];
}

export function buildMcpArtifacts(): Promise<{
  code: string;
  notices: string;
  packages: BundledPackageNotice[];
}>;

export function buildMcpBundle(): Promise<string>;
