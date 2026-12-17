
"""add user role

Revision ID: fda9c9099332
Revises: b6e9af705df3
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "fda9c9099332"
down_revision: Union[str, Sequence[str], None] = "b6e9af705df3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "role",
            sa.String(length=20),
            nullable=False,
            server_default="customer"
        )
    )


def downgrade() -> None:
    op.drop_column("users", "role")
