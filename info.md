# Общая информация по проведению миграции прод базы

## Примерная логика изменений

### Первым делом организации

- Взять листинг организаций из zammad
- Взять листинг организаций из старой базы
- Смэтчить организацию из базы с организацией из zammad по названию
- Для записи в базе храним только нижеуказанные поля , все что в них не входит, берется из zammad
```go
type Organisation struct {
	UUID                  string `gorm:"primaryKey;default:gen_random_uuid()" json:"organisation_uuid"`
	ExternalID            uint   `gorm:"not null;uniqueIndex" json:"external_id"`
	PurchasedLicenceCount uint   `json:"purchased_licence_count"`

	LicenceCountType model.LicenceCountType `gorm:"not null;default:1" json:"licence_count_type"`
	Status           model.ActiveStatus     `gorm:"not null;default:1" json:"status"`
	Notation         string                 `gorm:"column:notation" json:"notation"`
}
```
- Лишние поля убираются, добавляется ExternalID для смэтченой организации из zammad

### Вторым делом пользователи

- Взять листинг пользователей из zammad
- Взять листинг пользователей из старой базы
- По имени смэтчить пользователя с аналогичным из zammad
- Если пользователь не смэтчился, и его нет в zammad, ничего не делаем, запись из базы удаляем, заменяем все ссылки на него на базового пользователя
- Для записи в базе храним только нижеуказанные поля, все что в них не входит, берется из zammad""
```go
type User struct {
	UUID       string             `gorm:"primaryKey;default:gen_random_uuid()" json:"user_uuid"`
	ExternalID int                `gorm:"not null;uniqueIndex" json:"external_id"`
	Role       model.UserRole     `gorm:"not null" json:"role"`
	Status     model.ActiveStatus `gorm:"not null; default:1" json:"status"`
}
```
- Лишние поля убираются, добавляется ExternalID для смэчтенного пользователя из zammad

### Про базового пользователя

- У нас определен один главный пользователь, который выполняет роль админа
- При любой непонятной ситуации, когда пользователь не нашелся в заммад и нам не на кого сослаться в записи лицензии, ссылаемся на него
- Запись базового пользователя важно сметчить со старым пользователем админа в старой базе, это надо сделать первым делом

### Лицензии

- Каждая запись лицензии ссылается на внутренние айди пользователей и организаций, заммад в этом практически не участвует.
- Наша цель в том, чтобы вообще не менять ничего в этих записях, под ууидами, на которые ссылаются лицензии должны уже плавно быть подставлены измененные модели с external_id
- Этот шаг, надо обозначить как важный фактор успеха, и предупреждать, если это является невозможным по какой либо причине (например не сметчился пользователь и приходится указать на админа)


## До-после

- вот так выглядела старая модель пользователя в базе 

```go
type User struct {
	UUID             string             `gorm:"primaryKey;default:gen_random_uuid()" json:"user_uuid"`
	Email            string             `gorm:"not null;unique" json:"email"`
	Name             string             `json:"name"`
	Surname          string             `json:"surname"`
	Phone            string             `json:"phone"`
	Position         string             `json:"position"`
	OrganisationUUID string             `gorm:"column:organisation_uuid" json:"-"`
	Organisation     Organisation       `gorm:"foreignKey:OrganisationUUID;references:UUID;constraint:OnDelete:RESTRICT" json:"organisation"`
	SubOrganisation  []Organisation     `gorm:"many2many:user_to_sub_organisations;constraint:OnDelete:CASCADE" json:"sub_organisation"`
	PasswordHash     string             `gorm:"not null" json:"-"`
	Role             model.UserRole     `gorm:"not null" json:"role"`
	Status           model.ActiveStatus `gorm:"not null;default:1" json:"status"`
}
```
вот так она выглядит после интеграции с zammad
```go
type User struct {
	UUID       string             `gorm:"primaryKey;default:gen_random_uuid()" json:"user_uuid"`
	ExternalID int                `gorm:"not null;uniqueIndex" json:"external_id"`
	Role       model.UserRole     `gorm:"not null" json:"role"`
	Status     model.ActiveStatus `gorm:"not null; default:1" json:"status"`
}
```

- вот так выглядела модель организации

```go
type Organisation struct {
	UUID                  string `gorm:"primaryKey;default:gen_random_uuid()" json:"organisation_uuid"`
	Name                  string `gorm:"not null;unique" json:"name"`
	PurchasedLicenceCount uint   `json:"purchased_licence_count"`

	LicenceCountType model.LicenceCountType `gorm:"not null;default:1" json:"licence_count_type"`
	Status           model.ActiveStatus     `gorm:"not null;default:1" json:"status"`
	Notation         string                 `gorm:"column:notation" json:"notation"`
}
```

Вот так она выглядит после интеграции

```go
type Organisation struct {
	UUID                  string `gorm:"primaryKey;default:gen_random_uuid()" json:"organisation_uuid"`
	ExternalID            uint   `gorm:"not null;uniqueIndex" json:"external_id"`
	PurchasedLicenceCount uint   `json:"purchased_licence_count"`

	LicenceCountType model.LicenceCountType `gorm:"not null;default:1" json:"licence_count_type"`
	Status           model.ActiveStatus     `gorm:"not null;default:1" json:"status"`
	Notation         string                 `gorm:"column:notation" json:"notation"`
}
```

## Что еще важно знать

- Креды и url для zammad, имя и айди админа в старой базе, имя и айди админа в zammad будут указаны в env
