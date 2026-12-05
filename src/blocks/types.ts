/** One catalogue entry: the ID, API and intended use of a block. */
export type BlockEntry = {id: string; title: string; family: 'text' | 'lower-third' | 'card' | 'chart' | 'code' | 'diagram' | 'map' | 'kinetic'; props: string[]; sample?: string; when?: string};
