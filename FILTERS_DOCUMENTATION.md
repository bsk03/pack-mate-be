# Enhanced Filter System Documentation

## Overview

The enhanced filter system provides comprehensive filtering capabilities for API endpoints, including support for relation filters and nested relation filters. This system is built on top of Drizzle ORM and provides a flexible, type-safe way to filter data.

## Features

- **Basic Field Filtering**: Filter by any field in the main table
- **Relation Filtering**: Filter by fields in related tables
- **Nested Relation Filtering**: Filter by fields in nested relations (e.g., `trip.user.email`)
- **Multiple Operators**: Support for various comparison operators
- **Pagination**: Built-in pagination support
- **Sorting**: Flexible sorting options

## Filter Operators

### Basic Operators

- `field=value` - Exact match
- `field_like=value` - LIKE search (case-insensitive)
- `field_not=value` - Not equal
- `field_in=value1,value2,value3` - IN array
- `field_min=value` - Greater than or equal (numeric)
- `field_max=value` - Less than or equal (numeric)
- `field_gte=value` - Greater than or equal (numeric)
- `field_lte=value` - Less than or equal (numeric)

### Boolean Fields

- `field=true` - Boolean true
- `field=false` - Boolean false

## Relation Filtering

### Basic Relation Filters

Use dot notation to filter by related table fields:

- `relation.field=value` - Filter by field in related table
- `relation.field_like=value` - LIKE search in related table
- `relation.field_in=value1,value2` - IN array in related table

### Nested Relation Filters

For deeper relations, use multiple dots:

- `relation.nestedRelation.field=value` - Filter by nested relation field
- `relation.nestedRelation.field_like=value` - LIKE search in nested relation

## Usage Examples

### Trip Filtering

#### Basic Trip Filters

```
GET /trips?name_like=beach&destination=Spain&dateStart_gte=2024-01-01
```

#### Relation Filters

```
GET /trips?trip_items.quantity_min=2&items.category=clothing
```

#### Nested Relation Filters

```
GET /trips?user.email_like=@gmail.com&user.refreshTokens.isRevoked=false
```

### Item Filtering

#### Basic Item Filters

```
GET /items?name_like=shirt&category=clothing&createdAt_gte=2024-01-01
```

## Configuration

### Trip Routes Configuration

```typescript
createDrizzleFilterMiddleware(tripTable, {
	allowedFilters: [
		'name',
		'destination',
		'description',
		'dateStart',
		'dateEnd',
		'createdAt',
	],
	relationFilters: {
		trip_items: {
			table: itemTrip,
			foreignKey: 'tripId',
			localKey: 'id',
		},
		items: {
			table: item,
			foreignKey: 'id',
			localKey: 'itemId',
		},
		user: {
			table: users,
			foreignKey: 'id',
			localKey: 'userId',
			nestedRelations: {
				refreshTokens: {
					table: refreshTokens,
					foreignKey: 'userId',
					localKey: 'id',
				},
			},
		},
	},
	defaultSort: 'dateStart',
});
```

### Item Routes Configuration

```typescript
createDrizzleFilterMiddleware(itemTable, {
	allowedFilters: ['name', 'category', 'createdAt'],
	defaultSort: 'createdAt',
});
```

## Pagination

The filter system includes built-in pagination:

- `page=1` - Page number (starts from 1)
- `limit=20` - Items per page (max 100)
- `sort=fieldName` - Sort field
- `order=asc|desc` - Sort order

### Example

```
GET /trips?page=2&limit=10&sort=dateStart&order=desc
```

## Response Format

All filtered endpoints return data in this format:

```json
{
  "status": "ok",
  "result": {
    "pagination": {
      "total": 100,
      "page": 1,
      "limit": 20,
      "totalPages": 5
    },
    "trips": [...], // or "items": [...] for item endpoints
  }
}
```

## Error Handling

Invalid filter parameters return a 400 error:

```json
{
	"error": "Invalid filter parameters",
	"details": "Specific error message"
}
```

## Security

- Only configured `allowedFilters` are processed
- Relation filters must be explicitly configured
- All filters are validated before processing
- SQL injection protection through Drizzle ORM

## Performance Considerations

- Use indexes on frequently filtered fields
- Limit the number of relation filters for better performance
- Consider pagination limits for large datasets
- Use specific filters rather than broad LIKE searches when possible

## Advanced Examples

### Complex Trip Filtering

```
GET /trips?name_like=summer&destination_in=Spain,France&dateStart_gte=2024-06-01&dateEnd_lte=2024-08-31&trip_items.quantity_min=1&items.category_in=clothing,accessories&user.email_like=@company.com
```

This query finds:

- Trips with "summer" in the name
- Destinations in Spain or France
- Starting after June 1, 2024
- Ending before August 31, 2024
- With at least 1 item
- Items in clothing or accessories category
- For users with company email addresses

### Item Filtering with Date Range

```
GET /items?name_like=shirt&category=clothing&createdAt_gte=2024-01-01&createdAt_lte=2024-12-31&sort=createdAt&order=desc&page=1&limit=50
```

This query finds:

- Items with "shirt" in the name
- In clothing category
- Created in 2024
- Sorted by creation date (newest first)
- First 50 results
