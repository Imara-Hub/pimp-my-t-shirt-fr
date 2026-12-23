import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * Typed documents for every operation in the .graphql files under src, from schema.graphql (the
 * backend's schema, copied by `yarn schema:pull`). Output in src/graphql/generated (not committed).
 */
const config: CodegenConfig = {
  schema: 'schema.graphql',
  documents: ['src/**/*.graphql'],
  ignoreNoDocuments: true,
  generates: {
    'src/graphql/generated/': {
      preset: 'client',
      presetConfig: { fragmentMasking: false },
      config: {
        useTypeImports: true,
        enumsAsTypes: true,
        scalars: { DateTime: 'string', JSONObject: 'Record<string, unknown>' },
      },
    },
  },
};

export default config;
