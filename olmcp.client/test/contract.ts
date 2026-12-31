// What the browser tests of the shared parts have in common. The values are those of the UI contract.
import { userEvent } from 'vitest/browser';

export const navy = 'rgb(11, 27, 69)';
export const ink = 'rgb(11, 23, 54)';
export const primary = 'rgb(36, 70, 224)';
export const primarySmall = 'rgb(31, 61, 196)';
export const gold = 'rgb(255, 200, 87)';
export const white = 'rgb(255, 255, 255)';
export const paleBlue = 'rgb(228, 236, 255)';
export const placeholderLight = 'rgb(220, 230, 255)';
export const placeholderNavy = 'rgb(43, 69, 152)';
export const textSecondary = 'rgb(81, 96, 127)';
export const textBody = 'rgb(61, 75, 105)';
export const onNavy = 'rgb(213, 222, 248)';
export const onNavySmall = 'rgb(195, 208, 245)';
export const divider = 'rgb(230, 236, 248)';
export const pageAdmin = 'rgb(241, 244, 251)';
export const textNavAdmin = 'rgb(51, 65, 95)';
export const borderPanel = 'rgb(220, 227, 240)';
export const borderSecondary = 'rgb(185, 197, 223)';
export const borderOnNavy = 'rgb(111, 134, 204)';
export const ridgeBack = 'rgb(28, 55, 137)';
export const ridgeBackFacet = 'rgb(40, 74, 176)';
export const ridgeMiddle = 'rgb(62, 99, 238)';
export const ridgeMiddleFacet = 'rgb(110, 140, 246)';
export const pagePublic = 'rgb(247, 249, 253)';
export const clear = 'rgba(0, 0, 0, 0)';

/** The fill and the text color that the browser paints now. */
export function paint(element: Element) {
  const style = getComputedStyle(element);
  return { fill: style.backgroundColor, text: style.color };
}

/** Holds Space down on a button, which is its pressed state, until release(). */
export async function press(element: HTMLElement | SVGElement) {
  element.focus();
  await userEvent.keyboard('[Space>]');
}

export const release = () => userEvent.keyboard('[/Space]');

/** Sizes are measured with the site's own fonts. */
export async function fontsReady() {
  await Promise.all([
    document.fonts.load('700 16px "Red Hat Display Variable"'),
    document.fonts.load('400 16px "Red Hat Text Variable"'),
  ]);
  await document.fonts.ready;
}

/** What of the words of an element stands outside its box less its padding, also a word that is too long. */
export function wordsOutside(element: Element) {
  const { left, right } = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const from = left + parseFloat(style.paddingLeft) - 0.5;
  const to = right - parseFloat(style.paddingRight) + 0.5;
  const range = document.createRange();
  range.selectNodeContents(element);
  return [...range.getClientRects()]
    .filter((words) => words.left < from || words.right > to)
    .map((words) => `${element.textContent}: ${Math.round(words.left - from)} and ${Math.round(to - words.right)} px`);
}
