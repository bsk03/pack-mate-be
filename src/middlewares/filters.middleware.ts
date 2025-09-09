import {
	and,
	asc,
	desc,
	eq,
	gte,
	inArray,
	like,
	lte,
	not,
	SQL,
	or,
} from 'drizzle-orm';
import { MySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core';
import { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { NextFunction, Request, Response } from 'express';

type AnyTable = PgTable | MySqlTable | SQLiteTable;
type AnyColumn = PgColumn | MySqlColumn | SQLiteColumn;

type FilteredRequest = Request & {
	drizzleFilters: {
		whereClause: SQL | undefined;
		orderBy: SQL;
		pagination: {
			limit: number;
			offset: number;
			page: number;
		};
	};
};

type RelationConfig = {
	table: AnyTable;
	foreignKey: string;
	localKey: string;
	alias?: string;
	nestedRelations?: Record<string, RelationConfig>;
};

type FilterMiddlewareOptions = {
	allowedFilters: string[];
	relationFilters?: Record<string, RelationConfig>;
	defaultSort?: string;
	maxLimit?: number;
	defaultLimit?: number;
};

type QueryParams = {
	[key: string]: string | string[] | undefined;
	sort?: string;
	order?: 'asc' | 'desc';
	limit?: string;
	page?: string;
};

export const createDrizzleFilterMiddleware = <T extends AnyTable>(
	table: T,
	options: FilterMiddlewareOptions
) => {
	const {
		allowedFilters,
		relationFilters = {},
		defaultSort = 'createdAt',
		maxLimit = 100,
		defaultLimit = 20,
	} = options;

	// Helper function to get column from table
	const getColumn = (table: AnyTable, field: string): AnyColumn | null => {
		return ((table as any)[field] as AnyColumn) || null;
	};

	// Helper function to process relation filters
	const processRelationFilter = (
		relationKey: string,
		field: string,
		value: string,
		operator: string
	): SQL | null => {
		const relationConfig = relationFilters[relationKey];
		if (!relationConfig) return null;

		if (field.includes('.')) {
			const [nestedRelationKey, nestedField] = field.split('.');
			const nestedConfig = relationConfig.nestedRelations?.[nestedRelationKey];

			if (!nestedConfig) return null;

			const nestedTable = nestedConfig.table;
			const nestedColumn = getColumn(nestedTable, nestedField);
			if (!nestedColumn) return null;

			switch (operator) {
				case '_min':
					const minValue = parseFloat(value);
					return !isNaN(minValue) ? gte(nestedColumn, minValue) : null;
				case '_max':
					const maxValue = parseFloat(value);
					return !isNaN(maxValue) ? lte(nestedColumn, maxValue) : null;
				case '_in':
					const arrayValue = value.split(',').filter(Boolean);
					return arrayValue.length > 0
						? inArray(nestedColumn, arrayValue)
						: null;
				case '_like':
					return like(nestedColumn, `%${value}%`);
				case '_not':
					return not(eq(nestedColumn, value));
				case '_gte':
					const gteValue = parseFloat(value);
					return !isNaN(gteValue) ? gte(nestedColumn, gteValue) : null;
				case '_lte':
					const lteValue = parseFloat(value);
					return !isNaN(lteValue) ? lte(nestedColumn, lteValue) : null;
				default:
					if (value === 'true' || value === 'false') {
						return eq(nestedColumn, value === 'true');
					}
					return eq(nestedColumn, value);
			}
		}

		const relationTable = relationConfig.table;
		const relationColumn = getColumn(relationTable, field);
		if (!relationColumn) return null;

		switch (operator) {
			case '_min':
				const minValue = parseFloat(value);
				return !isNaN(minValue) ? gte(relationColumn, minValue) : null;
			case '_max':
				const maxValue = parseFloat(value);
				return !isNaN(maxValue) ? lte(relationColumn, maxValue) : null;
			case '_in':
				const arrayValue = value.split(',').filter(Boolean);
				return arrayValue.length > 0
					? inArray(relationColumn, arrayValue)
					: null;
			case '_like':
				return like(relationColumn, `%${value}%`);
			case '_not':
				return not(eq(relationColumn, value));
			case '_gte':
				const gteValue = parseFloat(value);
				return !isNaN(gteValue) ? gte(relationColumn, gteValue) : null;
			case '_lte':
				const lteValue = parseFloat(value);
				return !isNaN(lteValue) ? lte(relationColumn, lteValue) : null;
			default:
				if (value === 'true' || value === 'false') {
					return eq(relationColumn, value === 'true');
				}
				return eq(relationColumn, value);
		}
	};

	return (req: Request, res: Response, next: NextFunction): void => {
		try {
			const conditions: SQL[] = [];
			const query = req.query as QueryParams;

			const {
				sort,
				order = 'desc',
				limit = defaultLimit.toString(),
				page = '1',
				...filters
			} = query;

			const parsedLimit = Math.min(
				Math.max(1, parseInt(limit as string) || defaultLimit),
				maxLimit
			);
			const parsedPage = Math.max(1, parseInt(page as string) || 1);

			Object.entries(filters).forEach(([key, value]) => {
				if (!value || Array.isArray(value)) return;

				const stringValue = value as string;

				// Check if this is a relation filter (contains dot notation)
				const isRelationFilter = key.includes('.');

				if (isRelationFilter) {
					const [relationKey, fieldWithOperator] = key.split('.');

					// Check if relation is configured
					if (!relationFilters[relationKey]) return;

					// Extract operator from field name
					const operators = [
						'_min',
						'_max',
						'_in',
						'_like',
						'_not',
						'_gte',
						'_lte',
					];
					let operator = '';
					let field = fieldWithOperator;

					for (const op of operators) {
						if (fieldWithOperator.endsWith(op)) {
							operator = op;
							field = fieldWithOperator.replace(op, '');
							break;
						}
					}

					const relationCondition = processRelationFilter(
						relationKey,
						field,
						stringValue,
						operator
					);
					if (relationCondition) {
						conditions.push(relationCondition);
					}
					return;
				}

				// Regular field filters
				if (!allowedFilters.includes(key)) return;

				if (key.endsWith('_min')) {
					const field = key.replace('_min', '');
					const column = getColumn(table, field);
					if (column) {
						const numericValue = parseFloat(stringValue);
						if (!isNaN(numericValue)) {
							conditions.push(gte(column, numericValue));
						}
					}
				} else if (key.endsWith('_max')) {
					const field = key.replace('_max', '');
					const column = getColumn(table, field);
					if (column) {
						const numericValue = parseFloat(stringValue);
						if (!isNaN(numericValue)) {
							conditions.push(lte(column, numericValue));
						}
					}
				} else if (key.endsWith('_in')) {
					const field = key.replace('_in', '');
					const column = getColumn(table, field);
					if (column) {
						const arrayValue = stringValue.split(',').filter(Boolean);
						if (arrayValue.length > 0) {
							conditions.push(inArray(column, arrayValue));
						}
					}
				} else if (key.endsWith('_like')) {
					const field = key.replace('_like', '');
					const column = getColumn(table, field);
					if (column) {
						conditions.push(like(column, `%${stringValue}%`));
					}
				} else if (key.endsWith('_not')) {
					const field = key.replace('_not', '');
					const column = getColumn(table, field);
					if (column) {
						conditions.push(not(eq(column, stringValue)));
					}
				} else if (key.endsWith('_gte')) {
					const field = key.replace('_gte', '');
					const column = getColumn(table, field);
					if (column) {
						const numericValue = parseFloat(stringValue);
						if (!isNaN(numericValue)) {
							conditions.push(gte(column, numericValue));
						}
					}
				} else if (key.endsWith('_lte')) {
					const field = key.replace('_lte', '');
					const column = getColumn(table, field);
					if (column) {
						const numericValue = parseFloat(stringValue);
						if (!isNaN(numericValue)) {
							conditions.push(lte(column, numericValue));
						}
					}
				} else {
					const column = getColumn(table, key);
					if (column) {
						if (stringValue === 'true' || stringValue === 'false') {
							conditions.push(eq(column, stringValue === 'true'));
						} else {
							conditions.push(eq(column, stringValue));
						}
					}
				}
			});

			const sortField = sort && getColumn(table, sort) ? sort : defaultSort;
			const sortColumn = getColumn(table, sortField);
			const orderBy = sortColumn
				? order === 'asc'
					? asc(sortColumn)
					: desc(sortColumn)
				: desc(getColumn(table, defaultSort)!);

			(req as FilteredRequest).drizzleFilters = {
				whereClause: conditions.length > 0 ? and(...conditions) : undefined,
				orderBy,
				pagination: {
					limit: parsedLimit,
					offset: (parsedPage - 1) * parsedLimit,
					page: parsedPage,
				},
			};

			next();
		} catch (error) {
			res.status(400).json({
				error: 'Invalid filter parameters',
				details: error instanceof Error ? error.message : 'Unknown error',
			});
		}
	};
};
