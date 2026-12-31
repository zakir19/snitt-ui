/**
 * The part of Standard Schema (standardschema.dev) that a form needs. Zod,
 * Valibot, ArkType and others implement it, so there is nothing to install.
 */
export interface StandardSchema<Output = unknown> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (value: unknown) => StandardResult<Output> | Promise<StandardResult<Output>>;
    readonly types?: { readonly input: unknown; readonly output: Output };
  };
}

export type StandardResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: readonly StandardIssue[] };

export interface StandardIssue {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[];
}

/** Messages by field name, the shape `Form` takes in `errors`. */
export type FormErrors = Record<string, string | string[]>;

export type SchemaOutcome<Output> = { value: Output; errors?: undefined } | { value?: undefined; errors: FormErrors };

/**
 * Checks a value against a schema and sorts the messages by field. A nested
 * path is joined with dots, so name the field `address.city`. A problem with no
 * path is filed under `form`.
 */
export async function validateSchema<Output>(
  schema: StandardSchema<Output>,
  value: unknown,
): Promise<SchemaOutcome<Output>> {
  const result = await schema['~standard'].validate(value);
  if (!result.issues) return { value: result.value };
  const errors: Record<string, string[]> = {};
  for (const issue of result.issues) {
    const name =
      issue.path?.map((segment) => String(typeof segment === 'object' ? segment.key : segment)).join('.') || 'form';
    (errors[name] ??= []).push(issue.message);
  }
  return { errors };
}
