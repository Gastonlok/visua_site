import {cache} from 'react';
import {publicDocuments} from '@/db/library';
import {publicTerms} from '@/db/library-terms';
import {listExperiences} from '@/lib/content';
import {libraryEntries,visibleTerms} from '@/lib/library';

export const loadLibrary=cache(async()=>{
 const [{items,unavailable},{documents,unavailable:missingDocuments},terms]=await Promise.all([listExperiences(),publicDocuments(),publicTerms()]);
 return {entries:libraryEntries(items,documents,terms),terms:visibleTerms(terms),unavailable,missingDocuments};
});
