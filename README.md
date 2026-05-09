# OpenAPI generation loses query DTO structure and collapses Zod DTO bodies to `string`

## Summary

I prepared a standalone reproduction project under:

- `repros/openapi-123-repro`

Using the published packages:

- `@tsuki-hono/common@0.0.2`
- `@tsuki-hono/openapi@0.0.2`

the current OpenAPI output reproduces three related issues:

1. object-style `@Query()` DTOs become a single query parameter named `arg0`
2. discriminated-union request bodies collapse to `{ "type": "string" }`
3. DTO-backed schemas are missing from `components.schemas`

## Reproduction

From `repros/openapi-123-repro`:

```text
npm install
npm run repro
npm run typecheck
```

The repro script writes:

- `artifacts/openapi.json`
- `artifacts/report.json`

## Minimal code shape

The repro uses:

- `search(@Query() query: SearchQueryDto)`
- `createProvider(@Body() body: ProviderBodyDto)`

where:

- `SearchQueryDto` is a Zod-backed object DTO
- `ProviderBodyDto` is a Zod-backed discriminated union using `providerKind`

## Actual behavior

### 1. Query DTO becomes `arg0`

Generated output:

```json
{
  "name": "arg0",
  "in": "query",
  "schema": {
    "type": "string"
  }
}
```

Instead of flattening the DTO into multiple query params (or at minimum preserving the DTO schema shape), the query object becomes a single anonymous parameter.

### 2. Discriminated-union body collapses to `string`

Generated request body schema:

```json
{
  "type": "string"
}
```

This loses the union structure entirely.

### 3. DTO schemas are missing from `components.schemas`

`components.schemas` is not emitted for the DTOs used in the repro, so there is no reusable schema component for either the query DTO or the body DTO.

## Expected behavior

### For object-style `@Query()` DTOs

Either:

- flatten the DTO fields into named query parameters

or, if flattening is not supported yet:

- preserve enough metadata that the generated parameter is not named `arg0`
- preserve the DTO object schema instead of degrading to `string`

### For Zod-backed discriminated-union body DTOs

The generated schema should retain the object/union structure, ideally with:

- `oneOf`
- discriminator property information
- literal discriminator values preserved

### For DTO-backed schemas generally

The DTO schemas should appear under `components.schemas` so body/query schemas can be referenced consistently.

## Why these three issues seem related

They all suggest that the current parameter/body metadata collected by Tsuki is not being preserved strongly enough when lowering into OpenAPI:

- query DTO shape is lost
- body DTO shape is lost
- schema component registration is missing

So this may be one root problem expressed in multiple places rather than three completely unrelated bugs.

## Artifacts

The repro script already generates machine-readable artifacts:

- `artifacts/openapi.json`
- `artifacts/report.json`

Current report output:

```json
{
  "issue1_queryObjectBecomesArg0": {
    "reproduced": true,
    "parameters": [
      {
        "name": "arg0",
        "in": "query",
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "issue2_discriminatedUnionBodyCollapsesToString": {
    "reproduced": true,
    "requestBodySchema": {
      "type": "string"
    }
  },
  "issue3_dtoSchemasMissingFromComponents": {
    "reproduced": true
  }
}
```