var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import 'reflect-metadata';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Body, Controller, Get, Module, Post, Query, ZodSchema, } from '@tsuki-hono/common';
import { createOpenApiDocument } from '@tsuki-hono/openapi';
import { z } from 'zod';
const searchQuerySchema = z.object({
    keyword: z.string(),
    page: z.number().optional(),
});
let SearchQueryDto = class SearchQueryDto {
    keyword;
    page;
};
SearchQueryDto = __decorate([
    ZodSchema(searchQuerySchema)
], SearchQueryDto);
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
]);
let ProviderBodyDto = class ProviderBodyDto {
};
ProviderBodyDto = __decorate([
    ZodSchema(providerBodySchema)
], ProviderBodyDto);
let DemoController = class DemoController {
    search(_query) {
        return null;
    }
    createProvider(_body) {
        return null;
    }
};
__decorate([
    Get('/search'),
    __param(0, Query()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SearchQueryDto]),
    __metadata("design:returntype", void 0)
], DemoController.prototype, "search", null);
__decorate([
    Post('/providers'),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ProviderBodyDto]),
    __metadata("design:returntype", void 0)
], DemoController.prototype, "createProvider", null);
DemoController = __decorate([
    Controller('demo')
], DemoController);
let DemoModule = class DemoModule {
};
DemoModule = __decorate([
    Module({
        controllers: [DemoController],
    })
], DemoModule);
const document = createOpenApiDocument(DemoModule, {
    title: 'Repro API',
    version: '0.0.0',
});
const searchParameters = document.paths['/demo/search']?.get?.parameters ?? [];
const providerSchema = document.components?.schemas?.ProviderBodyDto;
const report = {
    issue1_queryObjectBecomesArg0: {
        reproduced: searchParameters[0]?.name === 'arg0',
        parameters: searchParameters,
    },
    issue2_literalValueBecomesUndefinedEnum: {
        reproduced: JSON.stringify(providerSchema?.oneOf?.[0]?.properties?.providerKind?.enum) === JSON.stringify([undefined])
            && JSON.stringify(providerSchema?.oneOf?.[1]?.properties?.providerKind?.enum) === JSON.stringify([undefined]),
        firstBranchEnum: providerSchema?.oneOf?.[0]?.properties?.providerKind?.enum,
        secondBranchEnum: providerSchema?.oneOf?.[1]?.properties?.providerKind?.enum,
    },
    issue3_missingDiscriminatorMetadata: {
        reproduced: Boolean(providerSchema?.oneOf) && providerSchema?.discriminator === undefined,
        discriminator: providerSchema?.discriminator,
    },
};
const currentDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = dirname(currentDir);
const artifactsDir = join(projectRoot, 'artifacts');
mkdirSync(artifactsDir, { recursive: true });
writeFileSync(join(artifactsDir, 'openapi.json'), JSON.stringify(document, null, 2));
writeFileSync(join(artifactsDir, 'report.json'), JSON.stringify(report, null, 2));
console.log('OpenAPI repro report:');
console.log(JSON.stringify(report, null, 2));
console.log(`Artifacts written to: ${artifactsDir}`);
const allReproduced = Object.values(report).every(item => item.reproduced);
if (!allReproduced) {
    console.error('At least one expected reproduction no longer matches the current Tsuki behavior.');
    process.exit(1);
}
//# sourceMappingURL=main.js.map