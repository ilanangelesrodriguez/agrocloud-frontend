import type { ReactNode } from "react";

import { Card, Fieldset, Typography } from "@heroui/react";
import { FiBriefcase, FiUser, FiFileText } from "react-icons/fi";
import styles from "./access-request.module.css";

type Props = {
  step: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function FormSection({ step, title, description, children }: Props) {
  const Icon = step.startsWith("01") ? FiBriefcase : step.startsWith("02") ? FiUser : FiFileText;
  return (
    <Card className={styles.formCard}>
      <Card.Header className={styles.sectionHeader}>
        <span className={styles.sectionIcon}>
          <Icon aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 space-y-2">
          <Typography.Paragraph className="font-medium text-accent" size="xs">
            {step}
          </Typography.Paragraph>
          <Typography.Heading className="text-xl" level={2}>
            {title}
          </Typography.Heading>
          <Typography.Paragraph color="muted" size="sm">
            {description}
          </Typography.Paragraph>
        </div>
      </Card.Header>
      <Card.Content className={styles.sectionContent}>
        <Fieldset className="site-form-fieldset">
          <Fieldset.Legend className="sr-only">{title}</Fieldset.Legend>
          <Fieldset.Group>{children}</Fieldset.Group>
        </Fieldset>
      </Card.Content>
    </Card>
  );
}
