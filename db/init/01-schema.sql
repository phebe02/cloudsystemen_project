CREATE TABLE berichten (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  naam          varchar(50)  NOT NULL,
  tekst         varchar(500) NOT NULL,
  aangemaakt_op timestamptz  NOT NULL DEFAULT now()
);
