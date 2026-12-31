import { describe, expect, test } from 'vitest';

import { answerError, ApiError, type ApiErrorKind } from './errors';

describe('the kind of error', () => {
  test.each<[number, ApiErrorKind]>([
    [401, 'refused'],
    [403, 'refused'],
    [404, 'not-found'],
    [400, 'rejected'],
    [409, 'rejected'],
    [429, 'rejected'],
    [500, 'server'],
    [503, 'server'],
  ])('status %i gives %s', (status, kind) => {
    const error = answerError(status, undefined);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind, status, fieldErrors: {} });
  });
});

describe('problem details', () => {
  test('title, detail and field errors become fields of the error', () => {
    const error = answerError(400, {
      title: 'One or more validation errors occurred.',
      detail: 'Check the fields.',
      errors: { Title: ['A title is needed.'], Body: ['Too long.', 'No links.'] },
    });

    expect(error.title).toBe('One or more validation errors occurred.');
    expect(error.detail).toBe('Check the fields.');
    expect(error.fieldErrors).toEqual({ Title: ['A title is needed.'], Body: ['Too long.', 'No links.'] });
  });

  test.each([
    ['nothing', null],
    ['a text', 'Bad Gateway'],
    ['a list', [{ title: 'x' }]],
    ['fields of other types', { title: 1, detail: {}, errors: 'all' }],
    ['field errors that are not lists of text', { errors: { Title: 'needed', Body: [1] } }],
  ])('a body with %s gives an error without them', (_, body) => {
    const error = answerError(500, body);

    expect(error.kind).toBe('server');
    expect(error.title).toBeUndefined();
    expect(error.detail).toBeUndefined();
    expect(error.fieldErrors).toEqual({});
  });
});
