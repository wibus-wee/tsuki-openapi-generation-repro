import 'reflect-metadata'

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  Body,
  Controller,
  Get,
  Module,
  Post,
  Query,
  ZodSchema,
} from '@tsuki-hono/common'
import { createOpenApiDocument } from '@tsuki-hono/openapi'
import { z } from 'zod'

const searchQuerySchema = z.object({
  keyword: z.string(),
  page: z.number().optional(),
})

@ZodSchema(searchQuerySchema)
class SearchQueryDto {
  keyword!: string
  page?: number
}

const providerBodySchema = z.discriminatedUnion('providerKind', [
  z.object({
    providerKind: z.literal('openai-compatible'),
    config: z.object({
      baseUrl: z.string(),
      model: z.string(),
    }),
  }),
  z.object({
    providerKind: z.literal('acp'),
    config: z.object({
      agentId: z.string(),
    }),
  }),
])

@ZodSchema(providerBodySchema)
class ProviderBodyDto {}

@Controller('demo')
class DemoController {
  @Get('/search')
  search(@Query() _query: SearchQueryDto) {
    return null
  }

  @Post('/providers')
  createProvider(@Body() _body: ProviderBodyDto) {
    return null
  }
}

@Module({
  controllers: [DemoController],
})
class DemoModule {}

const document = createOpenApiDocument(DemoModule, {
  title: 'Repro API',
  version: '0.0.0',
})

const searchParameters = document.paths['/demo/search']?.get?.parameters ?? []
const providerRequestSchema = document.paths['/demo/providers']?.post?.requestBody?.content?.['application/json']?.schema
const componentsSchemas = document.components?.schemas
const searchQueryComponent = componentsSchemas?.SearchQueryDto as
  | { properties?: Record<string, { type?: string }>; required?: string[] }
  | undefined
const providerBodyComponent = componentsSchemas?.ProviderBodyDto as
  | {
      oneOf?: Array<{ properties?: Record<string, { enum?: unknown[] }> }>
      discriminator?: { propertyName?: string }
    }
  | undefined

const report = {
  issue1_queryObjectBecomesArg0: {
    reproduced:
      searchParameters[0]?.name === 'arg0'
      && JSON.stringify(searchParameters[0]?.schema) === JSON.stringify({ $ref: '#/components/schemas/SearchQueryDto' }),
    parameters: searchParameters,
  },
  issue2_zodSchemaLoweringIsBroken: {
    reproduced:
      searchQueryComponent?.properties?.page?.type === 'string'
      && Boolean(searchQueryComponent?.required?.includes('page'))
      && JSON.stringify(providerBodyComponent?.oneOf?.[0]?.properties?.providerKind?.enum) === JSON.stringify([null])
      && JSON.stringify(providerBodyComponent?.oneOf?.[1]?.properties?.providerKind?.enum) === JSON.stringify([null]),
    requestBodySchema: providerRequestSchema,
    searchQueryComponent,
    providerBodyComponent,
  },
  issue3_discriminatedUnionMissingDiscriminator: {
    reproduced: providerBodyComponent?.discriminator === undefined,
    discriminator: providerBodyComponent?.discriminator,
  },
}

const currentDir = dirname(fileURLToPath(import.meta.url))
const projectRoot = dirname(currentDir)
const artifactsDir = join(projectRoot, 'artifacts')

mkdirSync(artifactsDir, { recursive: true })
writeFileSync(join(artifactsDir, 'openapi.json'), JSON.stringify(document, null, 2))
writeFileSync(join(artifactsDir, 'report.json'), JSON.stringify(report, null, 2))

console.log('OpenAPI repro report:')
console.log(JSON.stringify(report, null, 2))
console.log(`Artifacts written to: ${artifactsDir}`)

const allReproduced = Object.values(report).every(item => item.reproduced)

if (!allReproduced) {
  console.error('At least one expected reproduction no longer matches the current Tsuki behavior.')
  process.exit(1)
}