export const reviewWordLimit = 100;
export const countWords = (text: string) => text.match(/\S+/g)?.length ?? 0;
