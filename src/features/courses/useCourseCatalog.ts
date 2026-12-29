import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { getCourseOptions } from './courseCatalogApi';

export const useCourseOptions = () => useQuery({ queryKey: queryKeys.courseOptions, queryFn: getCourseOptions });
