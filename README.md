# OpenAPI generation keeps `arg0`, lowers Zod schemas incorrectly, and misses discriminators

## Summary

I prepared a standalone reproduction project under:

- `repros/openapi-123-repro`

Using the published packages:

- `@tsuki-hono/common@0.0.2`
- `@tsuki-hono/openapi@0.0.2`

the current OpenAPI output reproduces three related issues:

1. object-style `@Query()` DTOs become a single query parameter named `arg0`
2. Zod schema lowering is incorrect for `optional` and `literal`
3. discriminated unions are emitted without `discriminator`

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
    "$ref": "#/components/schemas/SearchQueryDto"
  }
}
```

Instead of flattening the DTO into multiple query params, the query object becomes a single anonymous parameter.

### 2. Zod schema lowering is incorrect

Generated component schemas show two wrong behaviors:

```json
{
  "SearchQueryDto": {
    "properties": {
      "page": {
        "type": "string"
      }
    },
    "required": ["keyword", "page"]
  },
  "ProviderBodyDto": {
    "oneOf": [
      {
        "properties": {
          "providerKind": {
            "enum": [null]
          }
        }
      }
    ]
  }
}
```

- `z.number().optional()` becomes `type: string` and is marked required
- `z.literal(...)` values degrade to `null`

### 3. Discriminated union is missing `discriminator`

`ProviderBodyDto` is emitted as `oneOf`, but without:

```json
{
  "discriminator": {
    "propertyName": "providerKind"
  }
}
```

## Expected behavior

### For object-style `@Query()` DTOs

Either:

- flatten the DTO fields into named query parameters

or, if flattening is not supported yet:

- preserve enough metadata that the generated parameter is not named `arg0`
- preserve object query fields in a usable way

### For Zod-backed schemas generally

- `optional` should remain optional
- scalar field types should remain correct
- `literal` values should remain intact

### For discriminated unions

The generated schema should retain:

- `oneOf`
- `discriminator.propertyName`
- correct literal discriminator values

## Why these three issues seem related

They all suggest that the current parameter/body metadata collected by Tsuki is not being preserved strongly enough when lowering into OpenAPI:

- query DTO shape is lost
- body DTO lowering is partially incorrect
- discriminator metadata is lost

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
          "$ref": "#/components/schemas/SearchQueryDto"
        }
      }
    ]
  },
  "issue2_zodSchemaLoweringIsBroken": {
    "reproduced": true
  },
  "issue3_discriminatedUnionMissingDiscriminator": {
    "reproduced": true
  }
}
```